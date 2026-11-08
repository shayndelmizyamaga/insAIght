
package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.UserEntity;
import com.csit321g4.gith4ppens.insaight.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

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

        String normalizedName = name.trim();
        String normalizedEmail = email.trim().toLowerCase(java.util.Locale.ROOT);

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException(
                "Email already registered");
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

    // DELETE - Remove a user
    public boolean deleteUser(Integer id) {
        if (!userRepository.existsById(id)) {
            return false;
        }
        userRepository.deleteById(id);
        return true;
    }
}
