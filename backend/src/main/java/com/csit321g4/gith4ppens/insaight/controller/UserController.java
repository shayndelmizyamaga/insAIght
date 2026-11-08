package com.csit321g4.gith4ppens.insaight.controller;

import com.csit321g4.gith4ppens.insaight.dto.UserRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import com.csit321g4.gith4ppens.insaight.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // CREATE - Add a new user
    @PostMapping
    public ResponseEntity<UserResponse> createUser(@RequestBody UserRequest request) {
        var user = userService.createUser(
                request.name(),
                request.email(),
                request.password()
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(UserResponse.from(user));
    }

    // READ - Get all users
    @GetMapping
    public List<UserResponse> getAllUsers() {
        return userService.getAllUsers()
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    // READ - Get user by ID
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Integer id) {
        return userService.getUserById(id)
                .map(user -> ResponseEntity.ok(
                        UserResponse.from(user)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // UPDATE - Update user name
    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Integer id,
            @RequestBody UserRequest request) {

        return userService.updateUser(id, request.name())
                .map(user -> ResponseEntity.ok(
                        UserResponse.from(user)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // DELETE - Remove a user
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(
            @PathVariable Integer id) {

        if (userService.deleteUser(id)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
