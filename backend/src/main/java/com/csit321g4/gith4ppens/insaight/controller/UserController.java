package com.csit321g4.gith4ppens.insaight.controller;

import com.csit321g4.gith4ppens.insaight.dto.UserUpdateRequest;
import com.csit321g4.gith4ppens.insaight.dto.ChangePasswordRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import com.csit321g4.gith4ppens.insaight.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.hibernate.exception.ConstraintViolationException;
import com.csit321g4.gith4ppens.insaight.exception.DuplicateEmailException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.context.SecurityContextRepository;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final SecurityContextRepository securityContextRepository;

    public UserController(UserService userService, SecurityContextRepository securityContextRepository) {
        this.userService = userService;
        this.securityContextRepository = securityContextRepository;
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentUser(
            Authentication authentication,
            @RequestBody UserUpdateRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {
        UserResponse principal = currentUser(authentication);
        UserResponse updated = userService.updateProfile(principal.userId(), request)
                .map(UserResponse::from)
                .orElseThrow(() -> new org.springframework.security.access.AccessDeniedException("Authenticated user required"));

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(updated, null, authentication.getAuthorities()));
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, servletRequest, servletResponse);
        return ResponseEntity.ok(updated);
    }

    @PutMapping("/me/password")
    public ResponseEntity<Map<String, String>> changeCurrentUserPassword(
            Authentication authentication,
            @RequestBody(required = false) ChangePasswordRequest request) {
        UserResponse principal = currentUser(authentication);
        userService.changePassword(principal.userId(), request);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }

    // Return the authenticated user's current database record.
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        UserResponse principal = currentUser(authentication);
        return userService.getUserById(principal.userId())
                .map(user -> ResponseEntity.ok(UserResponse.from(user)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Account listing is not available to ordinary authenticated users.
    @GetMapping
    public ResponseEntity<Void> getAllUsers() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    // READ - Get user by ID
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable Integer id,
            Authentication authentication) {
        if (!currentUser(authentication).userId().equals(id)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return userService.getUserById(id)
            .map(user -> ResponseEntity.ok(
                    UserResponse.from(user)))
            .orElseGet(() ->
                    ResponseEntity.notFound().build());
    }

    // UPDATE - Update user information
    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Integer id,
            @RequestBody UserUpdateRequest request) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    // DELETE - Remove a user
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(
            @PathVariable Integer id) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    private UserResponse currentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserResponse user)) {
            throw new org.springframework.security.access.AccessDeniedException("Authenticated user required");
        }
        return user;
    }

    // ERROR - Handle invalid input
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleInvalidInput(
            IllegalArgumentException exception) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", exception.getMessage()));
    }

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateEmail(DuplicateEmailException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", exception.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleConstraintViolation(DataIntegrityViolationException exception) {
        if (!isEmailUniqueViolation(exception)) throw exception;
        return ResponseEntity.status(HttpStatus.CONFLICT)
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
