package com.csit321g4.gith4ppens.insaight.controller;

import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import com.csit321g4.gith4ppens.insaight.service.AiNotesSummarizationService;
import com.csit321g4.gith4ppens.insaight.service.AiNotesSummarizationService.NoteDraft;

@RestController
@RequestMapping("/note/api")
public class NoteDraftController {
    private final AiNotesSummarizationService summaries;
    private final CurrentUserProvider currentUser;

    public NoteDraftController(AiNotesSummarizationService summaries, CurrentUserProvider currentUser) {
        this.summaries = summaries;
        this.currentUser = currentUser;
    }

    public record GenerateDraftRequest(Integer materialId) {}
    public record DraftError(String message) {}

    @PostMapping("/generateDraft")
    public NoteDraft generateDraft(@RequestBody GenerateDraftRequest request) {
        int userId = currentUser.getCurrentUserId();
        if (request.materialId() == null || request.materialId() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a saved lesson to summarize.");
        }
        return summaries.generateFromMaterial(request.materialId(), userId);
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<DraftError> handleMaterialNotFound() {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new DraftError("This lesson is unavailable. Open one of your own saved lessons."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<DraftError> handleDraftError(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(new DraftError(error.getReason()));
    }
}
