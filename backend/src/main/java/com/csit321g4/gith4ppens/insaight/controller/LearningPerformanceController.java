package com.csit321g4.gith4ppens.insaight.controller;

import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g4.gith4ppens.insaight.dto.LearningPerformanceResponse;
import com.csit321g4.gith4ppens.insaight.service.LearningPerformanceService;

@RestController
@RequestMapping("/performance/api")
@CrossOrigin(origins = "http://localhost:5173")
public class LearningPerformanceController {

    private final LearningPerformanceService performanceService;

    public LearningPerformanceController(
        LearningPerformanceService performanceService
    ) {
        this.performanceService = performanceService;
    }

    @GetMapping("/getPerformanceByUser/{userId}")
    public LearningPerformanceResponse getPerformanceByUser(
        @PathVariable("userId") int userId
    ) {
        return performanceService.getPerformanceByUser(userId);
    }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> notFound(NoSuchElementException e) {
        return Map.of("message", e.getMessage());
    }
}
