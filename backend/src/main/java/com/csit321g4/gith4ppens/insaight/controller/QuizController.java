package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.service.QuizService;

@RestController
@RequestMapping("quiz/api")
@CrossOrigin(origins = "http://localhost:5173")

public class QuizController {

    @Autowired
    QuizService quizService;

    // Default constructor
    public QuizController() { }

    @PostMapping("/generate")
    public String generateQuiz(@RequestBody Map<String, Object> payload) {
        String notes = payload.containsKey("notes") && payload.get("notes") != null 
            ? payload.get("notes").toString() : "";
        String title = payload.containsKey("title") && payload.get("title") != null 
            ? payload.get("title").toString() : "Generated Quiz";
        int numQuestions = payload.containsKey("numQuestions") && payload.get("numQuestions") != null
            ? Integer.parseInt(payload.get("numQuestions").toString()) 
            : 5;

        QuizEntity savedQuiz = quizService.generateAndSaveQuiz(title, notes, numQuestions);
        return savedQuiz.getQuestionsJson();
    }

    // Create
    @PostMapping("/postNewQuiz")
    public QuizEntity postQuiz(@RequestBody QuizEntity quiz) {
        return quizService.postQuiz(quiz);
    }

    // Read
    @GetMapping("/getAllQuizzes")
    public List<QuizEntity> getAllQuizzes() {
        return quizService.getAllQuizzes();
    }

    // Update
    @PutMapping("/putQuiz")
    public QuizEntity putQuiz(@RequestParam int id, @RequestBody QuizEntity newQuizDetails) {
        return quizService.putQuiz(id, newQuizDetails);
    }

    // Delete
    @DeleteMapping("/deleteQuiz/{id}")
    public String deleteQuiz(@PathVariable int id) {
        return quizService.deleteQuiz(id);
    }
}