package com.csit321g4.gith4ppens.insaight.entity;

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
    private int quizid;

    private String title;

    @Column(columnDefinition = "TEXT")
    private String sourceNotes;

    private int questionCount;

    @Column(columnDefinition = "TEXT")
    private String questionsJson;

    public QuizEntity() { }

    public QuizEntity(String title, String sourceNotes, int questionCount, String questionsJson) {
        this.title = title;
        this.sourceNotes = sourceNotes;
        this.questionCount = questionCount;
        this.questionsJson = questionsJson;
    }

    // GETTERS
    public int getQuizId() {
        return quizid;
    }

    public String getTitle() {
        return title;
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

    //SETTERS
    public void setTitle(String title) {
        this.title = title;
    }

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