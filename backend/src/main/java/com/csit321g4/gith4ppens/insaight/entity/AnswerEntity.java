package com.csit321g4.gith4ppens.insaight.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "answers")
public class AnswerEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int answerId;

    private Integer attemptId;
    private Integer questionId;
    private Integer submittedAnswer; // option index, null = not answered
    private Integer correctAnswer;   // copied so old results stay the same if a question is edited
    private String topic;
    private boolean correct;

    public AnswerEntity() { }

    public AnswerEntity(Integer attemptId, Integer questionId, Integer submittedAnswer,
                        Integer correctAnswer, String topic, boolean correct) {
        this.attemptId = attemptId;
        this.questionId = questionId;
        this.submittedAnswer = submittedAnswer;
        this.correctAnswer = correctAnswer;
        this.topic = topic;
        this.correct = correct;
    }

    public int getAnswerId() { return answerId; }
    public Integer getAttemptId() { return attemptId; }
    public Integer getQuestionId() { return questionId; }
    public Integer getSubmittedAnswer() { return submittedAnswer; }
    public Integer getCorrectAnswer() { return correctAnswer; }
    public String getTopic() { return topic; }
    public boolean isCorrect() { return correct; }
}
