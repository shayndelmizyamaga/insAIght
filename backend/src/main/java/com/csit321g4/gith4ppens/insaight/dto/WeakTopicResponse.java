package com.csit321g4.gith4ppens.insaight.dto;

import java.util.List;

public record WeakTopicResponse(
    int userId,
    int totalWeakTopics,
    List<WeakTopic> weakTopics,
    int totalIdentifiedTopics,
    int totalResolvedTopics,
    double resolutionRate
) {
    public record WeakTopic(
        Integer noteId,
        String topic,
        int totalAttempts,
        int correctAnswers,
        int incorrectAnswers,
        double accuracy,
        List<WeakQuestion> unresolvedQuestions
    ) {}

    public record WeakQuestion(
        int quizId,
        int questionId,
        int attemptId
    ) {}
}