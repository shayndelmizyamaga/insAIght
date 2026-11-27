package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;

import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class QuizService {

    @Autowired
    private QuizRepository quizRepo;

    @Autowired
    private QuestionService questionService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private record QuizTemplate(
        String topic,
        String questionTemplate,
        List<String> options,
        int correctAnswer
    ) {}

    public QuizService() { }

    @Transactional
    public QuizEntity generateAndSaveQuiz(Integer userId, Integer noteId, String title, String sourceNotes, int numQuestions) {
        String snippet = (sourceNotes != null && sourceNotes.length() > 60)
            ? sourceNotes.substring(0, 60) + "..."
            : (sourceNotes != null && !sourceNotes.isBlank() ? sourceNotes : "Lesson summary");
        int count = Math.max(1, Math.min(10, numQuestions));

        List<QuizTemplate> templates = loadTemplates();
        var persistedQuestions = new ArrayList>();

        if (!templates.isEmpty()) {
            for (int i = 0; i < count; i++) {
                QuizTemplate template = templates.get(i % templates.size());
                int cycleNum = (i / templates.size()) + 1;

                String topic = cycleNum > 1 ? template.topic() + " " + cycleNum : template.topic();
                String questionText = template.questionTemplate().replace("{snippet}", snippet);

                QuestionEntity qEntity = new QuestionEntity();
                qEntity.setTopic(topic);
                qEntity.setQuestion(questionText);
                qEntity.setOptions(new ArrayList<>(template.options()));
                qEntity.setCorrectAnswer(template.correctAnswer());
                qEntity = questionService.postQuestion(qEntity);

                Map<String, Object> questionObj = new LinkedHashMap<>();
                questionObj.put("id", qEntity.getId());
                questionObj.put("topic", qEntity.getTopic());
                questionObj.put("question", qEntity.getQuestion());
                questionObj.put("options", qEntity.getOptions());
                questionObj.put("correctAnswer", qEntity.getCorrectAnswer());
                persistedQuestions.add(questionObj);
            }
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
            count,
            questionsJson
        );

        return quizRepo.save(newQuiz);
    }

    private List<QuizTemplate> loadTemplates() {
        try (InputStream inputStream = new ClassPathResource("quizTemplates.json").getInputStream()) {
            QuizTemplate[] templates = objectMapper.readValue(inputStream, QuizTemplate[].class);
            return Arrays.asList(templates);
        } catch (Exception e) {
            System.out.println("Error loading quizTemplates.json: " + e.getMessage());
            return Collections.emptyList();
        }
    }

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

// package com.csit321g4.gith4ppens.insaight.service;

// import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
// import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;

// import com.fasterxml.jackson.core.type.TypeReference;
// import com.fasterxml.jackson.databind.ObjectMapper;

// import org.springframework.beans.factory.annotation.Autowired;
// import org.springframework.core.io.ClassPathResource;
// import org.springframework.stereotype.Service;

// import java.io.InputStream;
// import java.util.*;

// @Service 
// public class QuizService {
    
//     @Autowired
//     QuizRepository quizRepo;

//     private ObjectMapper objectMapper = new ObjectMapper();

//     public QuizService() { } // Default constructor

//     // These sets of functions are used to generate a quiz based on the 
//     // source notes and number of questions provided by the user. 
//     // The generated quiz is then saved to the database.
//     // This uses quizTemplates.json as a baseline for 'generating' questions for the sake of modularity.
//     public QuizEntity generateAndSaveQuiz(String title, String sourceNotes, int numQuestions) {
//         String snippet = (sourceNotes != null && sourceNotes.length() > 60) ? sourceNotes.substring(0, 60) + "..." : (sourceNotes != null ? sourceNotes : "Lesson summary");
//         int count = Math.max(1, Math.min(10, numQuestions));

//         // 1. Load from quizTemplates.json
//         List<Map<String, Object>> templates = loadTemplates();
//         List<Map<String, Object>> generatedQuestions = new ArrayList<>();

//         if (!templates.isEmpty()) {
//             for (int i = 0; i < count; i++) {
//                 Map<String, Object> template = templates.get(i % templates.size());
//                 int cycleNum = (i / templates.size()) + 1; // Calculate cycle number

//                 String baseTopic = template.get("topic").toString();
//                 String topic = cycleNum > 1 ? baseTopic + " " + cycleNum : baseTopic; // Append cycle number if greater than 1

//                 String rawTemplate = template.get("questionTemplate").toString();
//                 String questionText = rawTemplate.replace("{snippet}", snippet);

//                 Map<String, Object> questionObj = new HashMap<>();
//                 questionObj.put("id", i + 1);
//                 questionObj.put("topic", topic);
//                 questionObj.put("question", questionText);
//                 questionObj.put("options", template.get("options"));
//                 questionObj.put("correctAnswer", template.get("correctAnswer"));

//                 generatedQuestions.add(questionObj);
//             }
//         }

//         // 2. Convert generatedQuestions to JSON string to store inside MySQL
//         String questionsJson = "";
//         try {
//             questionsJson = objectMapper.writeValueAsString(generatedQuestions);
//         } catch (Exception e) {
//             questionsJson = "[]"; // falls back to an empty array
//         }

//         // 3. Create Entity and save to MySQL DB
//         QuizEntity newQuiz = new QuizEntity(
//             title != null ? title : "Untitled Quiz",
//             sourceNotes != null ? sourceNotes : "No source notes provided.",
//             count,
//             questionsJson
//         );

//         return quizRepo.save(newQuiz);
//     }

//     // Helper method to read quizTemplates.json
//     private List<Map<String, Object>> loadTemplates() {
//         try {
//             InputStream inputStream = new ClassPathResource("quizTemplates.json").getInputStream();
//             return objectMapper.readValue(inputStream, new TypeReference<List<Map<String, Object>>>() {});
//         } catch (Exception e) {
//             System.out.println("Error loading quizTemplates.json: " + e.getMessage());
//             return Collections.emptyList();
//         }
//     }

//     ///////////////////////////////////////////////////

//     // Create
//     public QuizEntity postQuiz(QuizEntity quiz) {
//         return quizRepo.save(quiz);
//     }

//     // Read
//     public List<QuizEntity> getAllQuizzes() {
//         return quizRepo.findAll();
//     }

//     public QuizEntity getQuizById(int id) {
//         return quizRepo.findById(id).orElse(null);
//     }

//     // Update
//     @SuppressWarnings ("finally")
//     public QuizEntity putQuiz(int id, QuizEntity newQuizDetails) {
//         QuizEntity quiz = new QuizEntity();
//         try {
//             quiz = quizRepo.findById(id).get();
//             quiz.setSourceNotes(newQuizDetails.getSourceNotes());
//             quiz.setQuestionCount(newQuizDetails.getQuestionCount());
//             quiz.setQuestionsJson(newQuizDetails.getQuestionsJson());
//         } catch (NoSuchElementException e) {
//             System.out.println("Quiz ID " + id + " does not exist!");
//         } finally {
//             return quizRepo.save(quiz);
//         }
//     }

//     // Delete
//     public String deleteQuiz(int id) {
//         String msg = "";
//         if (quizRepo.existsById(id)) {
//             quizRepo.deleteById(id);
//             msg = "Quiz with ID " + id + " deleted successfully.";
//         } else {
//             msg = "Quiz with ID " + id + " does not exist.";
//         }
//         return msg; 
//     }
// }
