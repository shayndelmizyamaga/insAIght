package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse;
import com.csit321g4.gith4ppens.insaight.dto.LearningPerformanceResponse;
import com.csit321g4.gith4ppens.insaight.dto.LearningPerformanceResponse.QuizPerformance;
import com.csit321g4.gith4ppens.insaight.dto.WeakTopicResponse;

@Service
public class LearningPerformanceService {

    private final AttemptService attemptService;
    private final WeakTopicService weakTopicService;

    public LearningPerformanceService(
            AttemptService attemptService,
            WeakTopicService weakTopicService) {
        this.attemptService = attemptService;
        this.weakTopicService = weakTopicService;
    }

    @Transactional(readOnly = true)
    public LearningPerformanceResponse getPerformanceByUser(int userId) {

        // Retrieve existing quiz results from J5
        List<AttemptResultResponse> results =
                attemptService.getResultsByUser(userId);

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

        // Retrieve existing weak topics from J7
        WeakTopicResponse weakTopicData =
                weakTopicService.getWeakTopics(userId);

        // Return learning performance data
        return new LearningPerformanceResponse(
                userId,
                totalCompletedAttempts,
                averageScore,
                historicalPerformance,
                weakTopicData.weakTopics());
    }
}