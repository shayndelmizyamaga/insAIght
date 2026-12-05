package com.csit321g4.gith4ppens.insaight.dto;

public record QuizUpdateRequest(Integer noteId, String title, String sourceNotes,
        Integer questionCount, String questionsJson) {}
