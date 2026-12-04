package com.csit321g4.gith4ppens.insaight.security;

import com.csit321g4.gith4ppens.insaight.dto.UserResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Provides the trusted user identity stored in the Spring Security session. */
@Component
public class CurrentUserProvider {

    public UserResponse getCurrentUser() {
        return getCurrentUser(SecurityContextHolder.getContext().getAuthentication());
    }

    public Integer getCurrentUserId() {
        return getCurrentUser().userId();
    }

    UserResponse getCurrentUser(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken
                || !(authentication.getPrincipal() instanceof UserResponse user)
                || user.userId() == null
                || user.userId() <= 0) {
            throw new AccessDeniedException("Authenticated user required");
        }
        return user;
    }
}
