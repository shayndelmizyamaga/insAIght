
package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.UserEntity;
import com.csit321g4.gith4ppens.insaight.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;
import java.util.Locale;
import java.nio.charset.StandardCharsets;
import org.springframework.transaction.annotation.Transactional;
import com.csit321g4.gith4ppens.insaight.dto.ChangePasswordRequest;
import com.csit321g4.gith4ppens.insaight.dto.UserUpdateRequest;
import com.csit321g4.gith4ppens.insaight.exception.DuplicateEmailException;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // READ - Get all users
    public List<UserEntity> getAllUsers() {
        return userRepository.findAll();
    }

    // READ - Get user by ID
    public Optional<UserEntity> getUserById(Integer id) {
        return userRepository.findById(id);
    }

    // CREATE - Add a new user
    public UserEntity createUser(String name, String email, String password) {
        if (name == null || name.isBlank() || email == null ||
                email.isBlank() || password == null || password.isBlank()) {
            throw new IllegalArgumentException(
                "Name, email, and password are required");
        }

        if (password.length() < 8) {
            throw new IllegalArgumentException("Password must contain at least 8 characters");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must be 72 UTF-8 bytes or fewer");
        }

        String normalizedName = name.trim();
        String normalizedEmail = email.trim().toLowerCase(java.util.Locale.ROOT);

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateEmailException();
        }

        UserEntity user = new UserEntity();
        user.setName(normalizedName);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole("STUDENT");

        return userRepository.save(user);
    }

    // UPDATE - Update user information
    // UPDATE - Update user information
    public Optional<UserEntity> updateUser(
        Integer id,
        String name,
        String email) {

        return userRepository.findById(id).map(user -> {
            user.setName(name);
            user.setEmail(email);
            return userRepository.save(user);
        });
    }

    public Optional<UserEntity> updateProfile(Integer id, UserUpdateRequest request) {
        if (request == null || request.name() == null || request.name().isBlank()
                || request.email() == null || request.email().isBlank()) {
            throw new IllegalArgumentException("Name and email are required");
        }
        String name = request.name().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (name.length() > 255) throw new IllegalArgumentException("Name must be 255 characters or fewer");
        if (email.length() > 255) throw new IllegalArgumentException("Email must be 255 characters or fewer");
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("Enter a valid email address");
        }
        return userRepository.findById(id).map(user -> {
            if (!email.equals(user.getEmail()) && userRepository.existsByEmailAndUserIdNot(email, id)) {
                throw new DuplicateEmailException();
            }
            user.setName(name);
            user.setEmail(email);
            return userRepository.saveAndFlush(user);
        });
    }

    @Transactional
    public void changePassword(Integer userId, ChangePasswordRequest request) {
        if (request == null || request.currentPassword() == null || request.currentPassword().isBlank()
                || request.newPassword() == null || request.newPassword().isBlank()) {
            throw new IllegalArgumentException("Current password and new password are required");
        }
        if (request.currentPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Current password must be 72 UTF-8 bytes or fewer");
        }
        String newPassword = request.newPassword();
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("Password must contain at least 8 characters");
        }
        if (newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must be 72 UTF-8 bytes or fewer");
        }

        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user was not found"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("New password must be different from the current password");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    // DELETE - Remove a user
    public boolean deleteUser(Integer id) {
        if (!userRepository.existsById(id)) {
            return false;
        }
        userRepository.deleteById(id);
        return true;
    }
}
