package com.echo.dto.response;

import com.echo.entity.User;
import lombok.Getter;

import java.time.Instant;

@Getter
public class UserResponse {
    private final Long id;
    private final String email;
    private final String fullName;
    private final String role;
    private final Instant createdAt;

    public UserResponse(User user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.fullName = user.getFullName();
        this.role = user.getRole().name();
        this.createdAt = user.getCreatedAt();
    }
}
