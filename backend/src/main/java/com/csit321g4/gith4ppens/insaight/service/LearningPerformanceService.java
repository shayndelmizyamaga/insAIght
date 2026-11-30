package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse;
import com.csit321g4.gith4ppens.insaight.dto.LearningPerformanceResponse;
import com.csit321g4.gith4ppens.insaight.dto.LearningPerformanceResponse.QuizPerformance;
import com.csit321g4.gith4ppens.insaight.repository.UserRepository;

@Service
public class LearningPerformanceService {

    private final AttemptService attemptService;
    private final UserRepository users;

    public LearningPerformanceService(
            AttemptService attemptService,
            UserRepository users) {
        this.attemptService = attemptService;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public LearningPerformanceResponse getPerformanceByUser(int userId) {

        // Validate that the user exists
        if (!users.existsById(userId)) {
            throw new NoSuchElementException("User not found.");
        }

        // Retrieve existing quiz results from J5
        List<AttemptResultResponse> results = attemptService.getResultsByUser(userId);

        // Count completed quiz attempts
        int totalCompletedAttempts = results.size();

        // Calculate average quiz score
        double averageScore = results.stream()
                .mapToDouble(AttemptResultResponse::score)
                .average()
                .orElse(0.0);

        // Round average score to two decimal places
        averageScore = Math.round(averageScore * 100.0) / 100.0;

        // Convert existing results into performance history
        List<QuizPerformance> historicalPerformance = results.stream()
                .map(result -> new QuizPerformance(
                        result.attemptId(),
                        result.quizId(),
                        result.attemptType(),
                        result.totalCorrect(),
                        result.totalQuestions(),
                        result.score(),
                        result.completedAt()))
                .toList();

        // Return learning performance data
        return new LearningPerformanceResponse(
                userId,
                totalCompletedAttempts,
                averageScore,
                historicalPerformance);
    }
}
