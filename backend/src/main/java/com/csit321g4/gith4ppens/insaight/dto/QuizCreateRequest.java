package com.csit321g4.gith4ppens.insaight.dto;

public record QuizCreateRequest(Integer noteId, String title, String sourceNotes,
        int questionCount, String questionsJson) {}
