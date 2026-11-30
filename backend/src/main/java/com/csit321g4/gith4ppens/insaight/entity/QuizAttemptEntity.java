package com.csit321g4.gith4ppens.insaight.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "quiz_attempts")
public class QuizAttemptEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int attemptId;

    private Integer userId;
    private Integer quizId;
    private Integer parentAttemptId; // set only for retakes
    private String attemptType;      // ORIGINAL or RETAKE
    private LocalDateTime attemptedAt;

    public QuizAttemptEntity() { }

    public QuizAttemptEntity(Integer userId, Integer quizId, Integer parentAttemptId) {
        this.userId = userId;
        this.quizId = quizId;
        this.parentAttemptId = parentAttemptId;
        this.attemptType = parentAttemptId == null ? "ORIGINAL" : "RETAKE";
        this.attemptedAt = LocalDateTime.now();
    }

    public int getAttemptId() { return attemptId; }
    public Integer getUserId() { return userId; }
    public Integer getQuizId() { return quizId; }
    public Integer getParentAttemptId() { return parentAttemptId; }
    public String getAttemptType() { return attemptType; }
    public LocalDateTime getAttemptedAt() { return attemptedAt; }
}
