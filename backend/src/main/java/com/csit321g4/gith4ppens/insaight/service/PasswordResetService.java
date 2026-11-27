package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.PasswordResetTokenEntity;
import com.csit321g4.gith4ppens.insaight.entity.UserEntity;
import com.csit321g4.gith4ppens.insaight.repository.PasswordResetTokenRepository;
import com.csit321g4.gith4ppens.insaight.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.frontend.url}")
    private String frontendUrl;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    // FORGOT PASSWORD
    @Transactional
    public void forgotPassword(String email) {

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                "Email is required."
            );
        }

        String normalizedEmail =
            email.trim().toLowerCase(Locale.ROOT);

        var optionalUser =
            userRepository.findByEmail(normalizedEmail);

        // Do not reveal whether an account exists
        if (optionalUser.isEmpty()) {
            return;
        }

        UserEntity user = optionalUser.get();

        // Remove previous reset tokens
        tokenRepository.deleteByUser(user);

        // Generate a secure random token
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);

        String token = Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString(randomBytes);

        // Save only the hashed token
        PasswordResetTokenEntity resetToken =
            new PasswordResetTokenEntity();

        resetToken.setTokenHash(hashToken(token));
        resetToken.setUser(user);
        resetToken.setExpiresAt(
            LocalDateTime.now().plusMinutes(15)
        );
        resetToken.setUsed(false);

        tokenRepository.save(resetToken);

        // Generate password reset link
        String resetLink = frontendUrl
            + "/reset-password?token=" + token;

        // Send email
        emailService.sendPasswordResetEmail(
            user.getEmail(),
            resetLink
        );
    }

    // RESET PASSWORD
    @Transactional
    public void resetPassword(
            String token,
            String newPassword) {

        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException(
                "Invalid password reset token."
            );
        }

        if (newPassword == null ||
                newPassword.isBlank() ||
                newPassword.length() < 8) {

            throw new IllegalArgumentException(
                "Password must contain at least 8 characters."
            );
        }

        if (newPassword.getBytes(
                StandardCharsets.UTF_8).length > 72) {

            throw new IllegalArgumentException(
                "Password is too long."
            );
        }

        PasswordResetTokenEntity resetToken =
            tokenRepository.findByTokenHash(hashToken(token))
                .orElseThrow(() ->
                    new IllegalArgumentException(
                        "Invalid password reset token."
                    )
                );

        if (resetToken.isUsed() ||
                !resetToken.getExpiresAt()
                    .isAfter(LocalDateTime.now())) {

            throw new IllegalArgumentException(
                "Password reset link is expired or already used."
            );
        }

        UserEntity user = resetToken.getUser();

        // Hash and update the new password
        user.setPasswordHash(
            passwordEncoder.encode(newPassword)
        );

        userRepository.save(user);

        // Invalidate the reset token
        resetToken.setUsed(true);
        tokenRepository.save(resetToken);
    }

    // Hash the reset token using SHA-256
    private String hashToken(String token) {

        try {
            MessageDigest digest =
                MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                token.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(
                "Unable to hash reset token.",
                exception
            );
        }
    }
}