package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse;
import com.csit321g4.gith4ppens.insaight.dto.SubmitAttemptRequest;
import com.csit321g4.gith4ppens.insaight.service.AttemptService;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;

@RestController
@RequestMapping("/attempt/api")
@CrossOrigin(origins = "http://localhost:5173")
public class AttemptController {

    private final AttemptService attemptService;
    private final CurrentUserProvider currentUser;

    public AttemptController(AttemptService attemptService, CurrentUserProvider currentUser) {
        this.attemptService = attemptService;
        this.currentUser = currentUser;
    }

    @PostMapping("/submit")
    @ResponseStatus(HttpStatus.CREATED)
    public AttemptResultResponse submit(@RequestBody SubmitAttemptRequest request) {
        currentUser.getCurrentUserId();
        return attemptService.submit(request);
    }

    @GetMapping("/getResult/{attemptId}")
    public AttemptResultResponse getResult(@PathVariable("attemptId") int attemptId) {
        currentUser.getCurrentUserId();
        return attemptService.getResult(attemptId);
    }

    @GetMapping("/getResultsByUser/{userId}")
    public List<AttemptResultResponse> getResultsByUser(@PathVariable("userId") int userId) {
        currentUser.getCurrentUserId();
        return attemptService.getResultsByUser(userId);
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public Map<String, String> forbidden(org.springframework.security.access.AccessDeniedException e) {
        return Map.of("message", e.getMessage());
    }

    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> conflict(IllegalStateException e) {
        return Map.of("message", e.getMessage());
    }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> notFound(NoSuchElementException e) {
        return Map.of("message", e.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> badRequest(IllegalArgumentException e) {
        return Map.of("message", e.getMessage());
    }
}
