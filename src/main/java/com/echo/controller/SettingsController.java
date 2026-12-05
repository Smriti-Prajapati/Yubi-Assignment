package com.echo.controller;

import com.echo.entity.User;
import com.echo.exception.EchoException;
import com.echo.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SettingsController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${echo.evaluation.llm.enabled:false}")
    private boolean llmEnabled;

    @Value("${echo.evaluation.llm.model:gpt-4o-mini}")
    private String llmModel;

    @Value("${echo.risk.severity-weights.CRITICAL:40}")
    private int criticalWeight;

    @Value("${echo.risk.severity-weights.HIGH:25}")
    private int highWeight;

    @Value("${echo.risk.severity-weights.MEDIUM:12}")
    private int mediumWeight;

    @Value("${echo.risk.severity-weights.LOW:5}")
    private int lowWeight;

    /**
     * Returns current system configuration visible to the frontend.
     * No secrets are exposed.
     */
    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getConfig() {
        Map<String, Object> config = new LinkedHashMap<>();

        Map<String, Object> evaluation = new LinkedHashMap<>();
        evaluation.put("deterministicEnabled", true);
        evaluation.put("llmEnabled", llmEnabled);
        evaluation.put("llmModel", llmEnabled ? llmModel : null);
        config.put("evaluation", evaluation);

        Map<String, Object> risk = new LinkedHashMap<>();
        risk.put("criticalWeight", criticalWeight);
        risk.put("highWeight", highWeight);
        risk.put("mediumWeight", mediumWeight);
        risk.put("lowWeight", lowWeight);
        risk.put("thresholds", Map.of("low", "0-19", "medium", "20-49", "high", "50-79", "critical", "80-100"));
        config.put("riskScoring", risk);

        return ResponseEntity.ok(config);
    }

    /**
     * Update the current user's display name.
     */
    @PatchMapping("/profile/name")
    @Transactional
    public ResponseEntity<Map<String, Object>> updateName(
            @Valid @RequestBody UpdateNameRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = userRepository.findByEmailIgnoreCase(userDetails.getUsername())
                .orElseThrow(() -> EchoException.notFound("User", userDetails.getUsername()));

        user.setFullName(request.getFullName().trim());
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("fullName", user.getFullName(), "message", "Name updated successfully"));
    }

    /**
     * Change the current user's password.
     * Requires current password verification.
     */
    @PostMapping("/profile/change-password")
    @Transactional
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = userRepository.findByEmailIgnoreCase(userDetails.getUsername())
                .orElseThrow(() -> EchoException.notFound("User", userDetails.getUsername()));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw EchoException.badRequest("Current password is incorrect");
        }

        if (request.getNewPassword().length() < 8) {
            throw EchoException.badRequest("New password must be at least 8 characters");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }

    // ── Request DTOs ──────────────────────────────────────────────────────────

    @Getter
    @Setter
    public static class UpdateNameRequest {
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100, message = "Name must be 2-100 characters")
        private String fullName;
    }

    @Getter
    @Setter
    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "New password must be at least 8 characters")
        private String newPassword;
    }
}
