package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.concurrent.CompletableFuture;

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

import com.csit321g4.gith4ppens.insaight.dto.QuizCreateRequest;
import com.csit321g4.gith4ppens.insaight.dto.QuizUpdateRequest;
import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import com.csit321g4.gith4ppens.insaight.service.NoteService;
import com.csit321g4.gith4ppens.insaight.service.QuizService;

@RestController
@RequestMapping("/quiz/api")
@CrossOrigin(origins = "http://localhost:5173")
public class QuizController {

    private final QuizService quizService;
    private final CurrentUserProvider currentUser;
    private final NoteService noteService;

    public record GenerateQuizRequest(
        Integer noteId,
        String title,
        String notes,
        Integer numQuestions,
        String questionType,
        List<String> weakTopics
    ) {
        public GenerateQuizRequest(
            Integer noteId,
            String title,
            String notes,
            Integer numQuestions,
            String questionType
        ) {
            this(noteId, title, notes, numQuestions, questionType, null);
        }
    }

    public QuizController(QuizService quizService, CurrentUserProvider currentUser, NoteService noteService) {
        this.quizService = quizService;
        this.currentUser = currentUser;
        this.noteService = noteService;
    }

    @PostMapping(value = "/generate-stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter generateQuizStream(@RequestBody GenerateQuizRequest payload) {
        int userId = currentUser.getCurrentUserId();
        Integer noteId = payload.noteId();
        String notes = payload.notes() != null ? payload.notes() : "";
        if (noteId != null) {
            NoteEntity note = noteService.getOwnedNote(noteId, userId);
            notes = java.util.stream.Stream.of(note.getSummary(), note.getKeyPoints())
                .filter(value -> value != null && !value.isBlank())
                .collect(java.util.stream.Collectors.joining("\n"));
        }
        SseEmitter emitter = new SseEmitter(120_000L); // 2-minute timeout
        final String sourceNotes = notes;
        String title = payload.title() != null ? payload.title() : "Generated Quiz";
        int numQuestions = payload.numQuestions() != null ? payload.numQuestions() : 5;
        String questionType = (payload.questionType() != null && !payload.questionType().isBlank())
            ? payload.questionType().trim()
            : "multiple-choice";
        List<String> weakTopics = payload.weakTopics() != null
            ? payload.weakTopics().stream()
                .filter(t -> t != null && !t.isBlank())
                .map(String::trim)
                .distinct()
                .toList()
            : List.of();

        CompletableFuture.runAsync(() -> {
            try {
                java.util.function.Consumer<String> emitterSink = statusMessage -> {
                    try {
                        emitter.send(SseEmitter.event()
                            .name("status")
                            .data(statusMessage));
                    } catch (Exception ignored) {}
                };

                QuizEntity savedQuiz = weakTopics.isEmpty()
                    ? quizService.generateAndSaveQuiz(
                        userId,
                        noteId,
                        title,
                        sourceNotes,
                        numQuestions,
                        questionType,
                        emitterSink
                    )
                    : quizService.generateAndSaveQuiz(
                        userId,
                        noteId,
                        title,
                        sourceNotes,
                        numQuestions,
                        questionType,
                        weakTopics,
                        emitterSink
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
    public QuizEntity postQuiz(@RequestBody QuizCreateRequest request) {
        int userId = currentUser.getCurrentUserId();
        validateNote(request.noteId(), userId);
        QuizEntity quiz = new QuizEntity(userId, request.noteId(), request.title(), request.sourceNotes(), request.questionCount(), request.questionsJson());
        return quizService.postQuiz(quiz, userId);
    }

    @GetMapping("/getAllQuizzes")
    public List<QuizEntity> getAllQuizzes() {
        return quizService.getAllQuizzes(currentUser.getCurrentUserId());
    }

    @GetMapping("/getQuiz/{id}")
    public QuizEntity getQuizById(@PathVariable int id) {
        return quizService.getQuizById(id, currentUser.getCurrentUserId());
    }

    @GetMapping("/getQuizzesByUser/{userId}")
    public List<QuizEntity> getQuizzesByUser(@PathVariable int userId) {
        int authenticatedUserId = currentUser.getCurrentUserId();
        if (userId != authenticatedUserId) throw new org.springframework.security.access.AccessDeniedException("User ID does not match authenticated user");
        return quizService.getQuizzesByUserId(authenticatedUserId);
    }

    @GetMapping("/getQuizzesByNote/{noteId}")
    public List<QuizEntity> getQuizzesByNote(@PathVariable int noteId) {
        int userId = currentUser.getCurrentUserId();
        noteService.getOwnedNote(noteId, userId);
        return quizService.getQuizzesByNoteId(userId, noteId);
    }

    @PutMapping("/putQuiz")
    public QuizEntity putQuiz(@RequestParam int id, @RequestBody QuizUpdateRequest request) {
        int userId = currentUser.getCurrentUserId();
        QuizEntity existing = quizService.getQuizById(id, userId);
        Integer requestedNote = request.noteId() != null ? request.noteId() : existing.getNoteId();
        validateNote(requestedNote, userId);
        QuizEntity details = new QuizEntity(userId, requestedNote, request.title(), request.sourceNotes(),
            request.questionCount() != null ? request.questionCount() : 0, request.questionsJson());
        return quizService.putQuiz(id, details, userId);
    }

    @DeleteMapping("/deleteQuiz/{id}")
    public String deleteQuiz(@PathVariable int id) {
        return quizService.deleteQuiz(id, currentUser.getCurrentUserId());
    }

    private void validateNote(Integer noteId, int userId) {
        if (noteId != null) noteService.getOwnedNote(noteId, userId);
    }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public String handleForbidden(RuntimeException ex) { return ex.getMessage(); }

    @ExceptionHandler({IllegalStateException.class, IllegalArgumentException.class, RuntimeException.class})
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public String handleGenerationError(RuntimeException ex) {
        ex.printStackTrace();
        return ex.getMessage() != null
            ? ex.getMessage()
            : "Something went wrong while generating the quiz. Please try again.";
    }
}