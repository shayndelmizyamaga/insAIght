package com.csit321g4.gith4ppens.insaight.controller;

import com.csit321g4.gith4ppens.insaight.dto.UserUpdateRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import com.csit321g4.gith4ppens.insaight.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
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
}
