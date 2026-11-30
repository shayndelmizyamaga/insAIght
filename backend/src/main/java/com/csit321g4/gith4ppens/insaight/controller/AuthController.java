package com.csit321g4.gith4ppens.insaight.controller;

import com.csit321g4.gith4ppens.insaight.dto.LoginRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import com.csit321g4.gith4ppens.insaight.dto.ForgotPasswordRequest;
import com.csit321g4.gith4ppens.insaight.dto.ResetPasswordRequest;

import com.csit321g4.gith4ppens.insaight.service.AuthService;
import com.csit321g4.gith4ppens.insaight.service.UserService;
import com.csit321g4.gith4ppens.insaight.service.PasswordResetService;
import com.csit321g4.gith4ppens.insaight.exception.DuplicateEmailException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataIntegrityViolationException;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final PasswordResetService passwordResetService;
    private final SecurityContextRepository securityContextRepository;

    public AuthController(
            AuthService authService,
            UserService userService,
            PasswordResetService passwordResetService,
            SecurityContextRepository securityContextRepository) {

        this.authService = authService;
        this.userService = userService;
        this.passwordResetService = passwordResetService;
        this.securityContextRepository = securityContextRepository;
    }

    // LOGIN
    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(
            @RequestBody LoginRequest request, HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {

        if (request == null) {
            throw new IllegalArgumentException("Email and password are required");
        }

        UserResponse user = authService.login(
            request.email(),
            request.password()
        );

        var authentication = new UsernamePasswordAuthenticationToken(user, null, java.util.List.of());
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        var existingSession = servletRequest.getSession(false);
        if (existingSession != null) {
            servletRequest.changeSessionId();
        } else {
            servletRequest.getSession(true);
        }
        securityContextRepository.saveContext(context, servletRequest, servletResponse);
        return ResponseEntity.ok(user);
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken());
    }

    @GetMapping("/session")
    public ResponseEntity<?> session() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserResponse)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Not authenticated"));
        }
        return ResponseEntity.ok(authentication.getPrincipal());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    // REGISTRATION
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(
            @RequestBody UserRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Name, email, and password are required");
        }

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

        return ResponseEntity
            .badRequest()
            .body(Map.of("error", exception.getMessage()));
    }

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateEmail(
            DuplicateEmailException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(Map.of("error", exception.getMessage()));
    }

    // DATABASE CONSTRAINT VIOLATION
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleConstraintViolation(
            DataIntegrityViolationException exception) {
        if (!isEmailUniqueViolation(exception)) throw exception;
        return ResponseEntity
            .status(HttpStatus.CONFLICT)
            .body(Map.of("error", "Email already registered"));
    }

    private boolean isEmailUniqueViolation(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof ConstraintViolationException violation) {
                String constraint = violation.getConstraintName();
                if (constraint != null && constraint.toLowerCase(java.util.Locale.ROOT).contains("email")) return true;
            }
            String message = cause.getMessage();
            if (message != null) {
                String lower = message.toLowerCase(java.util.Locale.ROOT);
                if (lower.contains("email") && (lower.contains("unique") || lower.contains("duplicate"))) return true;
            }
        }
        return false;
    }
}
