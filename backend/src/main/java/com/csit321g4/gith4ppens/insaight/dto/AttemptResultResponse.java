package com.csit321g4.gith4ppens.insaight.dto;

import java.time.LocalDateTime;
import java.util.List;

public record AttemptResultResponse(
    int attemptId,
    Integer userId,
    Integer quizId,
    Integer parentAttemptId,
    String attemptType,
    int totalCorrect,
    int totalQuestions,
    float score,
    LocalDateTime completedAt,
    List<AnswerResult> answers
) {
    public record AnswerResult(Integer questionId, String topic, Integer submittedAnswer,
                               Integer correctAnswer, boolean correct) { }
}
