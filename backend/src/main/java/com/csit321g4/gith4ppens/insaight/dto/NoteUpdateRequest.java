package com.csit321g4.gith4ppens.insaight.dto;

public record NoteUpdateRequest(
    String summary,
    String keyPoints,
    boolean isFinalized
) {}