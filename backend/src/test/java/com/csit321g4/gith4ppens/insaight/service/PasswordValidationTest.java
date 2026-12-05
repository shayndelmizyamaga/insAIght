package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.repository.UserRepository;
import com.csit321g4.gith4ppens.insaight.entity.UserEntity;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;

class PasswordValidationTest {
    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);

    @Test
    void registrationRequiresEightCharacters() {
        UserService service = new UserService(userRepository, passwordEncoder);

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.createUser("Student", "student@example.com", "short7"));

        assertEquals("Password must contain at least 8 characters", error.getMessage());
        verify(passwordEncoder, never()).encode("short7");
    }

    @Test
    void registrationRejectsMoreThan72Utf8Bytes() {
        UserService service = new UserService(userRepository, passwordEncoder);
        String tooLong = "é".repeat(37); // 74 UTF-8 bytes, 37 Java characters

        assertThrows(IllegalArgumentException.class,
                () -> service.createUser("Student", "student@example.com", tooLong));
        verify(passwordEncoder, never()).encode(tooLong);
    }

    @Test
    void registrationAcceptsExactly72Utf8Bytes() {
        UserService service = new UserService(userRepository, passwordEncoder);
        String boundary = "é".repeat(36);
        when(userRepository.existsByEmail("student@example.com")).thenReturn(false);
        when(userRepository.save(any(UserEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserEntity created = service.createUser("Student", "student@example.com", boundary);

        assertEquals("student@example.com", created.getEmail());
        verify(passwordEncoder).encode(boundary);
    }

    @Test
    void loginRejectsOversizedPasswordAsGenericInvalidCredentials() {
        AuthService service = new AuthService(userRepository, passwordEncoder);
        String tooLong = "é".repeat(37);

        SecurityException error = assertThrows(SecurityException.class,
                () -> service.login("student@example.com", tooLong));

        assertEquals("Invalid email or password", error.getMessage());
        verify(userRepository, never()).findByEmail("student@example.com");
        verify(passwordEncoder, never()).matches(tooLong, "hash");
    }
}
