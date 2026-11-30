package com.csit321g4.gith4ppens.insaight.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "results")
public class ResultEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int resultId;

    @Column(unique = true)
    private Integer attemptId;

    private int totalCorrect;
    private int totalQuestions;
    private float score; // percentage, 0 to 100
    private LocalDateTime completedAt;

    public ResultEntity() { }

    public ResultEntity(Integer attemptId, int totalCorrect, int totalQuestions, float score) {
        this.attemptId = attemptId;
        this.totalCorrect = totalCorrect;
        this.totalQuestions = totalQuestions;
        this.score = score;
        this.completedAt = LocalDateTime.now();
    }

    public int getResultId() { return resultId; }
    public Integer getAttemptId() { return attemptId; }
    public int getTotalCorrect() { return totalCorrect; }
    public int getTotalQuestions() { return totalQuestions; }
    public float getScore() { return score; }
    public LocalDateTime getCompletedAt() { return completedAt; }
}
