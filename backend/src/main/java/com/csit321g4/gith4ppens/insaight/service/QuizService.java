package com.csit321g4.gith4ppens.insaight.service;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;
import com.csit321g4.gith4ppens.insaight.service.AiQuizGeneratorService.GeneratedQuestion;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class QuizService {

    private static final Logger logger = LoggerFactory.getLogger(QuizService.class);

    @Autowired
    private QuizRepository quizRepo;

    @Autowired
    private QuestionService questionService;

    @Autowired
    private AiQuizGeneratorService aiQuizGeneratorService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private record PersistedQuestion(
        int id,
        String topic,
        String question,
        List<String> options,
        Integer correctAnswer
    ) {}

    private record TemplateItem(
        String topic,
        String questionTemplate,
        List<String> options,
        Integer correctAnswer
    ) {}

    public QuizService() { }

    @Transactional
    public QuizEntity generateAndSaveQuiz(
            Integer userId,
            Integer noteId,
            String title,
            String sourceNotes,
            int numQuestions,
            Consumer<String> statusCallback) {
        return generateAndSaveQuiz(userId, noteId, title, sourceNotes, numQuestions, "multiple-choice", List.of(), statusCallback);
    }

    @Transactional
    public QuizEntity generateAndSaveQuiz(
            Integer userId,
            Integer noteId,
            String title,
            String sourceNotes,
            int numQuestions,
            String questionType,
            Consumer<String> statusCallback) {
        return generateAndSaveQuiz(userId, noteId, title, sourceNotes, numQuestions, questionType, List.of(), statusCallback);
    }

    @Transactional
    public QuizEntity generateAndSaveQuiz(
            Integer userId,
            Integer noteId,
            String title,
            String sourceNotes,
            int numQuestions,
            String questionType,
            List<String> weakTopics,
            Consumer<String> statusCallback) {

        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException("Authenticated user is required to generate a quiz.");
        }

        int count = Math.max(1, Math.min(20, numQuestions));
        String normalizedType = normalizeQuestionType(questionType);
        List<String> sanitizedWeakTopics = (weakTopics == null)
            ? List.of()
            : weakTopics.stream()
                .filter(t -> t != null && !t.isBlank())
                .map(String::trim)
                .distinct()
                .toList();

        List<GeneratedQuestion> questionsToPersist;

        // Tier 1: Gemini AI
        try {
            questionsToPersist = sanitizedWeakTopics.isEmpty()
                ? aiQuizGeneratorService.generateQuestionsFromNotes(
                    sourceNotes, count, normalizedType, statusCallback
                )
                : aiQuizGeneratorService.generateQuestionsFromNotes(
                    sourceNotes, count, normalizedType, sanitizedWeakTopics, statusCallback
                );
        } catch (Exception aiEx) {
            // Tier 2: Backend local template fallback (still saves to MySQL)
            logger.warn(
                "AI quiz generation failed ({}); using the local quiz templates.",
                aiEx.getClass().getSimpleName()
            );
            if (statusCallback != null) {
                statusCallback.accept("All AI models failed! Falling back to a quiz template...");
            }
            questionsToPersist = generateFromLocalTemplates(sourceNotes, count, normalizedType, sanitizedWeakTopics);
        }

        List<PersistedQuestion> persistedQuestions = new ArrayList<>();

        for (GeneratedQuestion item : questionsToPersist) {
            QuestionEntity qEntity = new QuestionEntity();
            qEntity.setTopic(item.topic());
            qEntity.setQuestion(item.question());
            qEntity.setOptions(new ArrayList<>(item.options()));
            qEntity.setCorrectAnswer(item.correctAnswer());

            qEntity = questionService.postQuestion(qEntity);

            persistedQuestions.add(new PersistedQuestion(
                qEntity.getId(),
                qEntity.getTopic(),
                qEntity.getQuestion(),
                qEntity.getOptions(),
                qEntity.getCorrectAnswer()
            ));
        }

        String questionsJson;
        try {
            questionsJson = objectMapper.writeValueAsString(persistedQuestions);
        } catch (Exception e) {
            questionsJson = "[]";
        }

        QuizEntity newQuiz = new QuizEntity(
            userId,
            noteId,
            (title != null && !title.isBlank()) ? title : "Untitled Quiz",
            (sourceNotes != null && !sourceNotes.isBlank()) ? sourceNotes : "No source notes provided.",
            persistedQuestions.size(),
            questionsJson
        );

        return quizRepo.save(newQuiz);
    }

    private String normalizeQuestionType(String questionType) {
        if (questionType == null) return "multiple-choice";
        return switch (questionType.trim().toLowerCase()) {
            case "true-false" -> "true-false";
            case "mixed" -> "mixed";
            default -> "multiple-choice";
        };
    }

    private List<GeneratedQuestion> generateFromLocalTemplates(
            String sourceNotes, int count, String questionType, List<String> weakTopics) {
        String cleanNotes = (sourceNotes != null && !sourceNotes.isBlank())
            ? sourceNotes.trim()
            : "your submitted lesson notes";

        String[] segments = cleanNotes.split("(?<=[.!?])\\s+|\\r?\\n+");
        List<String> validSegments = new ArrayList<>();
        for (String seg : segments) {
            String trimmed = seg.trim();
            if (!trimmed.isEmpty()) {
                validSegments.add(trimmed.length() > 70 ? trimmed.substring(0, 70) + "..." : trimmed);
            }
        }
        if (validSegments.isEmpty()) {
            validSegments.add(cleanNotes.length() > 70 ? cleanNotes.substring(0, 70) + "..." : cleanNotes);
        }

        // Prioritize note segments mentioning any targeted weak topic
        if (weakTopics != null && !weakTopics.isEmpty()) {
            List<String> lowerTopics = weakTopics.stream()
                .map(t -> t.toLowerCase(Locale.ROOT))
                .toList();
            List<String> matching = new ArrayList<>();
            List<String> remaining = new ArrayList<>();
            for (String seg : validSegments) {
                String lowerSeg = seg.toLowerCase(Locale.ROOT);
                if (lowerTopics.stream().anyMatch(lowerSeg::contains)) {
                    matching.add(seg);
                } else {
                    remaining.add(seg);
                }
            }
            if (!matching.isEmpty()) {
                validSegments = new ArrayList<>(matching);
                validSegments.addAll(remaining);
            }
        }

        try (InputStream is = new ClassPathResource("quizTemplates.json").getInputStream()) {
            TemplateItem[] allTemplates = objectMapper.readValue(is, TemplateItem[].class);
            List<TemplateItem> filtered = java.util.Arrays.stream(allTemplates)
                .filter(t -> switch (questionType) {
                    case "true-false" -> t.options() != null && t.options().size() == 2;
                    case "multiple-choice" -> t.options() != null && t.options().size() > 2;
                    default -> true;
                })
                .toList();

            List<TemplateItem> activePool = filtered.isEmpty() ? List.of(allTemplates) : filtered;
            List<GeneratedQuestion> fallbackList = new ArrayList<>();

            for (int i = 0; i < count; i++) {
                TemplateItem tpl = activePool.get(i % activePool.size());
                int cycle = (i / activePool.size()) + 1;
                String snippet = validSegments.get(i % validSegments.size());

                String topic = (weakTopics != null && !weakTopics.isEmpty())
                    ? weakTopics.get(i % weakTopics.size())
                    : (cycle > 1 ? tpl.topic() + " " + cycle : tpl.topic());
                String questionText = tpl.questionTemplate().replace("{snippet}", "\"" + snippet + "\"");

                fallbackList.add(new GeneratedQuestion(
                    topic,
                    questionText,
                    new ArrayList<>(tpl.options()),
                    tpl.correctAnswer() != null ? tpl.correctAnswer() : 0
                ));
            }
            return fallbackList;
        } catch (Exception e) {
            throw new RuntimeException("Both AI generation and local template fallback failed.", e);
        }
    }

    public QuizEntity postQuiz(QuizEntity quiz, int userId) {
        quiz.setUserId(userId);
        return quizRepo.save(quiz);
    }

    public List<QuizEntity> getAllQuizzes(int userId) {
        return quizRepo.findByUserId(userId);
    }

    public List<QuizEntity> getQuizzesByUserId(Integer userId) {
        return quizRepo.findByUserId(userId);
    }

    public List<QuizEntity> getQuizzesByNoteId(Integer userId, Integer noteId) {
        return quizRepo.findByUserIdAndNoteId(userId, noteId);
    }

    public QuizEntity getQuizById(int id, int userId) {
        return quizRepo.findByQuizidAndUserId(id, userId)
            .orElseThrow(() -> new NoSuchElementException("Quiz ID " + id + " does not exist!"));
    }

    public QuizEntity putQuiz(int id, QuizEntity newQuizDetails, int userId) {
        QuizEntity quiz = quizRepo.findByQuizidAndUserId(id, userId)
            .orElseThrow(() -> new NoSuchElementException("Quiz ID " + id + " does not exist!"));

        if (newQuizDetails.getTitle() != null) quiz.setTitle(newQuizDetails.getTitle());
        quiz.setNoteId(newQuizDetails.getNoteId());
        if (newQuizDetails.getSourceNotes() != null) quiz.setSourceNotes(newQuizDetails.getSourceNotes());
        if (newQuizDetails.getQuestionCount() > 0) quiz.setQuestionCount(newQuizDetails.getQuestionCount());
        if (newQuizDetails.getQuestionsJson() != null) quiz.setQuestionsJson(newQuizDetails.getQuestionsJson());

        return quizRepo.save(quiz);
    }

    public String deleteQuiz(int id, int userId) {
        java.util.Optional<QuizEntity> ownedQuiz = quizRepo.findByQuizidAndUserId(id, userId);
        if (ownedQuiz.isEmpty()) {
            return "Quiz with ID " + id + " does not exist.";
        }
        quizRepo.delete(ownedQuiz.get());
        return "Quiz with ID " + id + " deleted successfully.";
    }
}