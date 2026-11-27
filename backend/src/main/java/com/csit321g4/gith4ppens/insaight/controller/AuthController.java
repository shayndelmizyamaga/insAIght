package com.csit321g4.gith4ppens.insaight.controller;

import com.csit321g4.gith4ppens.insaight.dto.LoginRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import com.csit321g4.gith4ppens.insaight.dto.ForgotPasswordRequest;
import com.csit321g4.gith4ppens.insaight.dto.ResetPasswordRequest;

import com.csit321g4.gith4ppens.insaight.service.AuthService;
import com.csit321g4.gith4ppens.insaight.service.UserService;
import com.csit321g4.gith4ppens.insaight.service.PasswordResetService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final PasswordResetService passwordResetService;

    public AuthController(
            AuthService authService,
            UserService userService,
            PasswordResetService passwordResetService) {

        this.authService = authService;
        this.userService = userService;
        this.passwordResetService = passwordResetService;
    }

    // LOGIN
    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(
            @RequestBody LoginRequest request) {

        UserResponse user = authService.login(
            request.email(),
            request.password()
        );

        return ResponseEntity.ok(user);
    }

    // REGISTRATION
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(
            @RequestBody UserRequest request) {

        var user = userService.createUser(
            request.name(),
            request.email(),
            request.password()
        );

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(UserResponse.from(user));
    }

    // FORGOT PASSWORD
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @RequestBody ForgotPasswordRequest request) {

        passwordResetService.forgotPassword(
            request.email()
        );

        return ResponseEntity.ok(
            Map.of(
                "message",
                "If an account exists with this email, a password reset link will be sent."
            )
        );
    }

    // RESET PASSWORD
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @RequestBody ResetPasswordRequest request) {

        passwordResetService.resetPassword(
            request.token(),
            request.newPassword()
        );

        return ResponseEntity.ok(
            Map.of(
                "message",
                "Password reset successfully. You can now log in with your new password."
            )
        );
    }

    // INVALID LOGIN
    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<Map<String, String>> handleInvalidLogin(
            SecurityException exception) {

        return ResponseEntity
            .status(HttpStatus.UNAUTHORIZED)
            .body(Map.of("error", exception.getMessage()));
    }

    // INVALID INPUT
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleInvalidInput(
            IllegalArgumentException exception) {

        if ("Email already registered".equals(exception.getMessage())) {
            return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("error", exception.getMessage()));
        }

        return ResponseEntity
            .badRequest()
            .body(Map.of("error", exception.getMessage()));
    }

    // DATABASE CONSTRAINT VIOLATION
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleConstraintViolation(
            DataIntegrityViolationException exception) {

        return ResponseEntity
            .status(HttpStatus.CONFLICT)
            .body(Map.of("error", "Email already registered"));
    }
}