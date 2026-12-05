package com.csit321g4.gith4ppens.insaight.security;

import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CurrentUserProviderTest {

    private final CurrentUserProvider provider = new CurrentUserProvider();

    @Test
    void returnsAuthenticatedUserResponsePrincipal() {
        UserResponse user = new UserResponse(42, "A User", "user@example.com", "USER");

        assertSame(user, provider.getCurrentUser(authenticated(user)));
    }

    @Test
    void extractsAuthenticatedUserId() {
        UserResponse user = new UserResponse(42, "A User", "user@example.com", "USER");
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authenticated(user));
        SecurityContextHolder.setContext(context);
        try {
            assertEquals(42, provider.getCurrentUserId());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void rejectsMissingAuthentication() {
        assertThrows(AccessDeniedException.class, () -> provider.getCurrentUser(null));
    }

    @Test
    void rejectsUnauthenticatedAuthentication() {
        var authentication = UsernamePasswordAuthenticationToken.unauthenticated("user", "credentials");

        assertThrows(AccessDeniedException.class, () -> provider.getCurrentUser(authentication));
    }

    @Test
    void rejectsAnonymousAuthentication() {
        var authentication = new AnonymousAuthenticationToken("test-key", "anonymousUser",
                AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS"));

        assertThrows(AccessDeniedException.class, () -> provider.getCurrentUser(authentication));
    }

    @Test
    void rejectsUnexpectedPrincipalType() {
        assertThrows(AccessDeniedException.class,
                () -> provider.getCurrentUser(authenticated("user@example.com")));
    }

    @Test
    void rejectsNullAndNonPositiveUserIds() {
        assertThrows(AccessDeniedException.class,
                () -> provider.getCurrentUser(authenticated(new UserResponse(null, "A", "a@example.com", "USER"))));
        assertThrows(AccessDeniedException.class,
                () -> provider.getCurrentUser(authenticated(new UserResponse(0, "A", "a@example.com", "USER"))));
        assertThrows(AccessDeniedException.class,
                () -> provider.getCurrentUser(authenticated(new UserResponse(-1, "A", "a@example.com", "USER"))));
    }

    private UsernamePasswordAuthenticationToken authenticated(Object principal) {
        return UsernamePasswordAuthenticationToken.authenticated(principal, null, AuthorityUtils.NO_AUTHORITIES);
    }
}
