
package com.csit321g4.gith4ppens.insaight.dto;

import com.csit321g4.gith4ppens.insaight.entity.UserEntity;

public record UserResponse(
        Integer userId,
        String name,
        String email,
        String role
) {
    public static UserResponse from(UserEntity user) {
        return new UserResponse(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
