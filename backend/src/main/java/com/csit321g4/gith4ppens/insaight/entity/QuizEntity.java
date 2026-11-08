package com.csit321g4.gith4ppens.insaight.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quizzes")
public class QuizEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT")
    private String sourceNotes;
    private int questionCount;

    @Column(columnDefinition = "LONGTEXT")
    private String questionsJson;
    private LocalDateTime createdAt;

    public QuizEntity() {
        this.createdAt = LocalDateTime.now();
    }

    public QuizEntity(String sourceNotes, int questionCount, String questionsJson) {
        this();
        this.sourceNotes = sourceNotes;
        this.questionCount = questionCount;
        this.questionsJson = questionsJson;
    }

    // GETTERS
    public Long getId() {
        return id;
    }

    public String getSourceNotes() {
        return sourceNotes;
    }

    public int getQuestionCount() {
        return questionCount;
    }

    public String getQuestionsJson() {
        return questionsJson;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    //SETTERS
    public void setSourceNotes(String sourceNotes) {
        this.sourceNotes = sourceNotes;
    }

    public void setQuestionCount(int questionCount) {
        this.questionCount = questionCount;
    }

    public void setQuestionsJson(String questionsJson) {
        this.questionsJson = questionsJson;
    }
}