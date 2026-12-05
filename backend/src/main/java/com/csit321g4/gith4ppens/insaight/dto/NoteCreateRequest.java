package com.csit321g4.gith4ppens.insaight.dto;

public record NoteCreateRequest(
    int materialId,
    String summary,
    String keyPoints,
    boolean isFinalized
) {}