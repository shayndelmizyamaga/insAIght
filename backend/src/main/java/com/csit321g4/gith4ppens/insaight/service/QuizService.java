package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.*;

@Service 
public class QuizService {
    
    @Autowired
    QuizRepository quizRepo;

    private ObjectMapper objectMapper = new ObjectMapper();

    public QuizService() { } // Default constructor

    // These sets of functions are used to generate a quiz based on the 
    // source notes and number of questions provided by the user. 
    // The generated quiz is then saved to the database.
    // This uses quizTemplates.json as a baseline for 'generating' questions for the sake of modularity.
    public QuizEntity generateAndSaveQuiz(String title, String sourceNotes, int numQuestions) {
        String snippet = (sourceNotes != null && sourceNotes.length() > 60) ? sourceNotes.substring(0, 60) + "..." : (sourceNotes != null ? sourceNotes : "Lesson summary");
        int count = Math.max(1, Math.min(10, numQuestions));

        // 1. Load from quizTemplates.json
        List<Map<String, Object>> templates = loadTemplates();
        List<Map<String, Object>> generatedQuestions = new ArrayList<>();

        if (!templates.isEmpty()) {
            for (int i = 0; i < count; i++) {
                Map<String, Object> template = templates.get(i % templates.size());
                int cycleNum = (i / templates.size()) + 1; // Calculate cycle number

                String baseTopic = template.get("topic").toString();
                String topic = cycleNum > 1 ? baseTopic + " " + cycleNum : baseTopic; // Append cycle number if greater than 1

                String rawTemplate = template.get("questionTemplate").toString();
                String questionText = rawTemplate.replace("{snippet}", snippet);

                Map<String, Object> questionObj = new HashMap<>();
                questionObj.put("id", i + 1);
                questionObj.put("topic", topic);
                questionObj.put("question", questionText);
                questionObj.put("options", template.get("options"));
                questionObj.put("correctAnswer", template.get("correctAnswer"));

                generatedQuestions.add(questionObj);
            }
        }

        // 2. Convert generatedQuestions to JSON string to store inside MySQL
        String questionsJson = "";
        try {
            questionsJson = objectMapper.writeValueAsString(generatedQuestions);
        } catch (Exception e) {
            questionsJson = "[]"; // falls back to an empty array
        }

        // 3. Create Entity and save to MySQL DB
        QuizEntity newQuiz = new QuizEntity(
            title != null ? title : "Untitled Quiz",
            sourceNotes != null ? sourceNotes : "No source notes provided.",
            count,
            questionsJson
        );

        return quizRepo.save(newQuiz);
    }

    // Helper method to read quizTemplates.json
    private List<Map<String, Object>> loadTemplates() {
        try {
            InputStream inputStream = new ClassPathResource("quizTemplates.json").getInputStream();
            return objectMapper.readValue(inputStream, new TypeReference<List<Map<String, Object>>>() {});
        } catch (Exception e) {
            System.out.println("Error loading quizTemplates.json: " + e.getMessage());
            return Collections.emptyList();
        }
    }

    ///////////////////////////////////////////////////

    // Create
    public QuizEntity postQuiz(QuizEntity quiz) {
        return quizRepo.save(quiz);
    }

    // Read
    public List<QuizEntity> getAllQuizzes() {
        return quizRepo.findAll();
    }

    public QuizEntity getQuizById(Long id) {
        return quizRepo.findById(id).orElse(null);
    }

    // Update
    @SuppressWarnings ("finally")
    public QuizEntity putQuiz(Long id, QuizEntity newQuizDetails) {
        QuizEntity quiz = new QuizEntity();
        try {
            quiz = quizRepo.findById(id).get();
            quiz.setSourceNotes(newQuizDetails.getSourceNotes());
            quiz.setQuestionCount(newQuizDetails.getQuestionCount());
            quiz.setQuestionsJson(newQuizDetails.getQuestionsJson());
        } catch (NoSuchElementException e) {
            System.out.println("Quiz ID " + id + " does not exist!");
        } finally {
            return quizRepo.save(quiz);
        }
    }

    // Delete
    public String deleteQuiz(Long id) {
        String msg = "";
        if (quizRepo.existsById(id)) {
            quizRepo.deleteById(id);
            msg = "Quiz with ID " + id + " deleted successfully.";
        } else {
            msg = "Quiz with ID " + id + " does not exist.";
        }
        return msg; 
    }
}
