package com.echo.controller;

import com.echo.entity.SystemSetting;
import com.echo.entity.User;
import com.echo.exception.EchoException;
import com.echo.repository.SystemSettingRepository;
import com.echo.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
    private final SystemSettingRepository settingRepository;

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

    // ── Helpers ───────────────────────────────────────────────────────────────

    private boolean getBooleanSetting(String key, boolean defaultValue) {
        return settingRepository.findByKey(key)
                .map(s -> Boolean.parseBoolean(s.getValue()))
                .orElse(defaultValue);
    }

    private String getStringSetting(String key, String defaultValue) {
        return settingRepository.findByKey(key)
                .map(SystemSetting::getValue)
                .orElse(defaultValue);
    }

    // ── Config read (all authenticated roles) ────────────────────────────────

    @GetMapping("/config")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getConfig() {
        boolean llmEnabled = getBooleanSetting("evaluation.llm.enabled", false);
        boolean deterministicEnabled = getBooleanSetting("evaluation.deterministic.enabled", true);
        int minScore = Integer.parseInt(getStringSetting("risk.incident.auto-create-min-score", "20"));
        boolean autoCreateOnCritical = Boolean.parseBoolean(
                getStringSetting("risk.incident.auto-create-on-critical", "true"));

        Map<String, Object> config = new LinkedHashMap<>();

        Map<String, Object> evaluation = new LinkedHashMap<>();
        evaluation.put("deterministicEnabled", deterministicEnabled);
        evaluation.put("llmEnabled", llmEnabled);
        evaluation.put("llmModel", llmEnabled ? llmModel : null);
        config.put("evaluation", evaluation);

        Map<String, Object> risk = new LinkedHashMap<>();
        risk.put("criticalWeight", criticalWeight);
        risk.put("highWeight", highWeight);
        risk.put("mediumWeight", mediumWeight);
        risk.put("lowWeight", lowWeight);
        risk.put("autoCreateMinScore", minScore);
        risk.put("autoCreateOnCritical", autoCreateOnCritical);
        risk.put("thresholds", Map.of("low","0-19","medium","20-49","high","50-79","critical","80-100"));
        config.put("riskScoring", risk);

        return ResponseEntity.ok(config);
    }

    // ── Config write (ADMIN only) ─────────────────────────────────────────────

    @PatchMapping("/config")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> updateConfig(
            @RequestBody Map<String, Object> updates) {

        // Only allow specific safe keys — never expose arbitrary key writes
        Map<String, String> allowed = Map.of(
                "evaluation.llm.enabled",             "Toggle LLM evaluation on/off",
                "evaluation.deterministic.enabled",    "Toggle deterministic evaluation on/off",
                "risk.incident.auto-create-min-score", "Min risk score to auto-create incident",
                "risk.incident.auto-create-on-critical","Auto-create incident on critical violation"
        );

        updates.forEach((key, rawValue) -> {
            if (!allowed.containsKey(key)) return; // silently ignore unknown keys
            String value = String.valueOf(rawValue);
            SystemSetting setting = settingRepository.findByKey(key)
                    .orElseGet(() -> {
                        SystemSetting s = new SystemSetting();
                        s.setKey(key);
                        s.setDescription(allowed.get(key));
                        return s;
                    });
            setting.setValue(value);
            settingRepository.save(setting);
        });

        return getConfig(); // return updated state
    }

    // ── Profile: update name ──────────────────────────────────────────────────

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

    // ── Profile: change password ──────────────────────────────────────────────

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

    @Getter @Setter
    public static class UpdateNameRequest {
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100)
        private String fullName;
    }

    @Getter @Setter
    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "New password must be at least 8 characters")
        private String newPassword;
    }
}
