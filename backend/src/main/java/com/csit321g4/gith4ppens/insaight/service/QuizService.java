package com.csit321g4.gith4ppens.insaight.service;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;
import com.csit321g4.gith4ppens.insaight.service.AiQuizGeneratorService.GeneratedQuestion;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class QuizService {

    @Autowired
    private QuizRepository quizRepo;

    // My service used to persist individual questions into tblquestion
    @Autowired
    private QuestionService questionService;

    // AI service used to generate and validate questions from finalized notes
    @Autowired
    private AiQuizGeneratorService aiQuizGeneratorService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // Lightweight record serialized into JSON for the frontend quiz player
    private record PersistedQuestion(
        int id,
        String topic,
        String question,
        List<String> options,
        Integer correctAnswer
    ) {}

    public QuizService() { }

    /**
     * Generates AI-powered quiz questions from finalized notes, saves each question
     * into tblquestion via QuestionService, and saves the parent QuizEntity in MySQL.
     *
     * @param userId       ID of the logged-in student (nullable)
     * @param noteId       ID of the finalized note being studied (nullable)
     * @param title        Title of the lesson/quiz
     * @param sourceNotes  Finalized summary and key points text
     * @param numQuestions Desired number of questions (1 to 10)
     * @return The saved QuizEntity containing the serialized questions JSON
     */
    @Transactional
    public QuizEntity generateAndSaveQuiz(
            Integer userId,
            Integer noteId,
            String title,
            String sourceNotes,
            int numQuestions) {

        int count = Math.max(1, Math.min(10, numQuestions));

        // 1. Calls the AiQuizGeneratorService to generate and validate questions from the student's notes
        List<GeneratedQuestion> aiQuestions =
            aiQuizGeneratorService.generateQuestionsFromNotes(sourceNotes, count);

        List<PersistedQuestion> persistedQuestions = new ArrayList<>();

        // 2. Save each validated AI question into tblquestion using teammate's QuestionService
        for (GeneratedQuestion aiQuestion : aiQuestions) {
            QuestionEntity qEntity = new QuestionEntity();
            qEntity.setTopic(aiQuestion.topic());
            qEntity.setQuestion(aiQuestion.question());
            qEntity.setOptions(new ArrayList<>(aiQuestion.options()));
            qEntity.setCorrectAnswer(aiQuestion.correctAnswer());

            // Persist to MySQL and retrieve the auto-generated database ID
            qEntity = questionService.postQuestion(qEntity);

            persistedQuestions.add(new PersistedQuestion(
                qEntity.getId(),
                qEntity.getTopic(),
                qEntity.getQuestion(),
                qEntity.getOptions(),
                qEntity.getCorrectAnswer()
            ));
        }

        // 3. Serialize the saved questions list to JSON for QuizEntity
        String questionsJson;
        try {
            questionsJson = objectMapper.writeValueAsString(persistedQuestions);
        } catch (Exception e) {
            questionsJson = "[]";
        }

        // 4. Save and return the parent QuizEntity record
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


    // Standard CRUD
    public QuizEntity postQuiz(QuizEntity quiz) {
        return quizRepo.save(quiz);
    }

    public List<QuizEntity> getAllQuizzes() {
        return quizRepo.findAll();
    }

    public List<QuizEntity> getQuizzesByUserId(Integer userId) {
        return quizRepo.findByUserId(userId);
    }

    public List<QuizEntity> getQuizzesByNoteId(Integer noteId) {
        return quizRepo.findByNoteId(noteId);
    }

    public QuizEntity getQuizById(int id) {
        return quizRepo.findById(id)
            .orElseThrow(() -> new NoSuchElementException("Quiz ID " + id + " does not exist!"));
    }

    public QuizEntity putQuiz(int id, QuizEntity newQuizDetails) {
        QuizEntity quiz = quizRepo.findById(id)
            .orElseThrow(() -> new NoSuchElementException("Quiz ID " + id + " does not exist!"));

        if (newQuizDetails.getTitle() != null) quiz.setTitle(newQuizDetails.getTitle());
        if (newQuizDetails.getUserId() != null) quiz.setUserId(newQuizDetails.getUserId());
        if (newQuizDetails.getNoteId() != null) quiz.setNoteId(newQuizDetails.getNoteId());
        if (newQuizDetails.getSourceNotes() != null) quiz.setSourceNotes(newQuizDetails.getSourceNotes());
        if (newQuizDetails.getQuestionCount() > 0) quiz.setQuestionCount(newQuizDetails.getQuestionCount());
        if (newQuizDetails.getQuestionsJson() != null) quiz.setQuestionsJson(newQuizDetails.getQuestionsJson());

        return quizRepo.save(quiz);
    }

    public String deleteQuiz(int id) {
        if (!quizRepo.existsById(id)) {
            return "Quiz with ID " + id + " does not exist.";
        }
        quizRepo.deleteById(id);
        return "Quiz with ID " + id + " deleted successfully.";
    }
}