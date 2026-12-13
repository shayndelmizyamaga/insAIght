package com.csit321g4.gith4ppens.insaight.dto;

import java.time.LocalDateTime;
import java.util.List;

public record LearningPerformanceResponse(
    Integer userId,
    int totalCompletedAttempts,
    double averageScore,
    List<QuizPerformance> historicalPerformance,
    List<WeakTopicResponse.WeakTopic> weakTopics
) {

    public record QuizPerformance(
        int attemptId,
        Integer quizId,
        String attemptType,
        int totalCorrect,
        int totalQuestions,
        float score,
        LocalDateTime completedAt
    ) { }
}