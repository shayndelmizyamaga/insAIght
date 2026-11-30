package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import com.csit321g4.gith4ppens.insaight.entity.UserEntity;
import com.csit321g4.gith4ppens.insaight.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse login(String email, String password) {
        if (email == null || password == null ||
                email.isBlank() || password.isBlank()) {
            throw new IllegalArgumentException(
                "Email and password are required"
            );
        }

        // BCrypt only considers up to 72 UTF-8 bytes. Reject longer input
        // as invalid credentials before passing it to the encoder.
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new SecurityException("Invalid email or password");
        }

        String normalizedEmail =
            email.trim().toLowerCase(Locale.ROOT);

        UserEntity user = userRepository
            .findByEmail(normalizedEmail)
            .orElseThrow(() ->
                new SecurityException("Invalid email or password")
            );

        if (!passwordEncoder.matches(
                password, user.getPasswordHash())) {
            throw new SecurityException(
                "Invalid email or password"
            );
        }

        return UserResponse.from(user);
    }
}
