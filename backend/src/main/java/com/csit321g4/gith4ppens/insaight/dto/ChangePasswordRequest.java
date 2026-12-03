package com.csit321g4.gith4ppens.insaight.dto;

public record ChangePasswordRequest(
        String currentPassword,
        String newPassword
) {}
