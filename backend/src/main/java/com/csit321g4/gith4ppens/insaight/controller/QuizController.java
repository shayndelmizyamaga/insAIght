package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.concurrent.CompletableFuture;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.service.QuizService;

@RestController
@RequestMapping("/quiz/api")
@CrossOrigin(origins = "http://localhost:5173")
public class QuizController {

    @Autowired
    private QuizService quizService;

    public record GenerateQuizRequest(
        Integer userId,
        Integer noteId,
        String title,
        String notes,
        Integer numQuestions,
        String questionType
    ) {}

    public QuizController() { }

    @PostMapping(value = "/generate-stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter generateQuizStream(@RequestBody GenerateQuizRequest payload) {
        SseEmitter emitter = new SseEmitter(120_000L); // 2-minute timeout

        String notes = payload.notes() != null ? payload.notes() : "";
        String title = payload.title() != null ? payload.title() : "Generated Quiz";
        int numQuestions = payload.numQuestions() != null ? payload.numQuestions() : 5;

        CompletableFuture.runAsync(() -> {
            try {
                QuizEntity savedQuiz = quizService.generateAndSaveQuiz(
                    payload.userId(),
                    payload.noteId(),
                    title,
                    notes,
                    numQuestions,
                    statusMessage -> {
                        try {
                            emitter.send(SseEmitter.event()
                                .name("status")
                                .data(statusMessage));
                        } catch (Exception ignored) {}
                    }
                );

                emitter.send(SseEmitter.event()
                    .name("complete")
                    .data(savedQuiz.getQuestionsJson(), MediaType.APPLICATION_JSON));
                emitter.complete();
            } catch (Exception ex) {
                try {
                    emitter.send(SseEmitter.event()
                        .name("error")
                        .data(ex.getMessage() != null ? ex.getMessage() : "Quiz generation failed."));
                } catch (Exception ignored) {}
                emitter.completeWithError(ex);
            }
        });

        return emitter;
    }

    @PostMapping("/postNewQuiz")
    public QuizEntity postQuiz(@RequestBody QuizEntity quiz) {
        return quizService.postQuiz(quiz);
    }

    @GetMapping("/getAllQuizzes")
    public List<QuizEntity> getAllQuizzes() {
        return quizService.getAllQuizzes();
    }

    @GetMapping("/getQuiz/{id}")
    public QuizEntity getQuizById(@PathVariable int id) {
        return quizService.getQuizById(id);
    }

    @GetMapping("/getQuizzesByUser/{userId}")
    public List<QuizEntity> getQuizzesByUser(@PathVariable int userId) {
        return quizService.getQuizzesByUserId(userId);
    }

    @GetMapping("/getQuizzesByNote/{noteId}")
    public List<QuizEntity> getQuizzesByNote(@PathVariable int noteId) {
        return quizService.getQuizzesByNoteId(noteId);
    }

    @PutMapping("/putQuiz")
    public QuizEntity putQuiz(@RequestParam int id, @RequestBody QuizEntity newQuizDetails) {
        return quizService.putQuiz(id, newQuizDetails);
    }

    @DeleteMapping("/deleteQuiz/{id}")
    public String deleteQuiz(@PathVariable int id) {
        return quizService.deleteQuiz(id);
    }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }

    /**
     * Catches AI generation or validation errors, logs the full stack trace to the
     * server terminal, and returns msg in the frontend
     */
    @ExceptionHandler({IllegalStateException.class, IllegalArgumentException.class, RuntimeException.class})
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public String handleGenerationError(RuntimeException ex) {
        ex.printStackTrace(); // Prints full details in your VS Code terminal
        return ex.getMessage() != null
            ? ex.getMessage()
            : "Something went wrong while generating the quiz. Please try again.";
    }
}