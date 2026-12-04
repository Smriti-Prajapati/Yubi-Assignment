package com.echo.service;

import com.echo.audit.AuditLogger;
import com.echo.dto.request.LoginRequest;
import com.echo.dto.response.AuthResponse;
import com.echo.dto.response.UserResponse;
import com.echo.entity.User;
import com.echo.exception.EchoException;
import com.echo.repository.UserRepository;
import com.echo.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final AuditLogger auditLogger;

    @Value("${echo.jwt.expiration-ms:86400000}")
    private long expirationMs;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
        } catch (AuthenticationException e) {
            throw new org.springframework.security.authentication.BadCredentialsException("Invalid credentials");
        }

        User user = userRepository.findByEmailIgnoreCase(request.getEmail())
                .orElseThrow(() -> EchoException.notFound("User", request.getEmail()));

        String accessToken = jwtTokenProvider.generateAccessToken(user.getEmail(), user.getRole().name());
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getEmail());

        auditLogger.logUserLogin(user.getEmail());

        return new AuthResponse(accessToken, refreshToken, "Bearer", expirationMs / 1000, new UserResponse(user));
    }

    /**
     * Issues a new access token for an already-authenticated user.
     * The refresh token itself is validated by the JWT filter before this runs.
     */
    @Transactional
    public AuthResponse refresh(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> EchoException.notFound("User", email));

        String accessToken = jwtTokenProvider.generateAccessToken(user.getEmail(), user.getRole().name());
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getEmail());

        return new AuthResponse(accessToken, refreshToken, "Bearer", expirationMs / 1000, new UserResponse(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getMe(String email) {
        return new UserResponse(userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> EchoException.notFound("User", email)));
    }
}
