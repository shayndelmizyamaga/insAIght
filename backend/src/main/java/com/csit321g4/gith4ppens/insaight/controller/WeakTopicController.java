package com.csit321g4.gith4ppens.insaight.controller;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;
import com.csit321g4.gith4ppens.insaight.dto.WeakTopicResponse;
import com.csit321g4.gith4ppens.insaight.service.WeakTopicService;

@RestController
@RequestMapping("/weak-topic/api")
@CrossOrigin(origins = "http://localhost:5173")
public class WeakTopicController {
    private final WeakTopicService service;
    public WeakTopicController(WeakTopicService service) { this.service = service; }

    @GetMapping("/user/{userId}")
    public WeakTopicResponse getWeakTopics(@PathVariable("userId") int userId) {
        return service.getWeakTopics(userId);
    }

    @ExceptionHandler(AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public Map<String, String> forbidden(AccessDeniedException e) {
        return Map.of("message", e.getMessage());
    }
}
