package com.csit321g4.gith4ppens.insaight.exception;

public class DuplicateEmailException extends RuntimeException {
    public DuplicateEmailException() {
        super("Email already registered");
    }
}
