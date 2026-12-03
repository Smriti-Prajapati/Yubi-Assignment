package com.echo.evaluation;

import com.echo.entity.PolicyVersion;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Rule-based policy evaluator.
 *
 * Reads detection configuration from each PolicyVersion and applies
 * the appropriate check to the transcript. Never calls external services.
 *
 * Detection config types:
 *   keyword_absence  - required phrases must appear in the transcript
 *   keyword_presence - banned phrases must NOT appear in the transcript
 *   pattern_match    - regex patterns must match the transcript
 *
 * Scope controls which speaker segments to scan:
 *   AGENT    - only lines starting with "AGENT:"
 *   CUSTOMER - only lines starting with "CUSTOMER:"
 *   BOTH     - full transcript
 *
 * Context window: number of characters around a match to include as evidence context.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DeterministicEvaluator implements ConversationEvaluator {

    private static final String EVALUATOR_TYPE = "DETERMINISTIC";
    private final ObjectMapper objectMapper;

    @Override
    public EvaluationResult evaluate(EvaluationContext context) {
        List<ViolationCandidate> violations = new ArrayList<>();
        String fullTranscript = context.getTranscript();

        if (fullTranscript == null || fullTranscript.isBlank()) {
            return EvaluationResult.builder()
                    .violations(violations)
                    .evaluatorType(EVALUATOR_TYPE)
                    .successful(true)
                    .notes("Empty transcript — no rules evaluated")
                    .build();
        }

        for (PolicyVersion pv : context.getPolicyVersionSnapshot()) {
            try {
                List<ViolationCandidate> candidates = applyPolicy(pv, fullTranscript);
                violations.addAll(candidates);
            } catch (Exception e) {
                log.error("Error evaluating policy {} v{}: {}",
                        pv.getPolicy().getCode(), pv.getVersion(), e.getMessage());
                // Continue with other policies; don't fail the entire evaluation
            }
        }

        return EvaluationResult.builder()
                .violations(violations)
                .evaluatorType(EVALUATOR_TYPE)
                .successful(true)
                .notes("Evaluated " + context.getPolicyVersionSnapshot().size() +
                        " policies; found " + violations.size() + " violations")
                .build();
    }

    @Override
    public boolean isAvailable() {
        return true; // Always available — no external dependency
    }

    @Override
    public String evaluatorType() {
        return EVALUATOR_TYPE;
    }

    // ---- Private evaluation logic ----

    private List<ViolationCandidate> applyPolicy(PolicyVersion pv, String fullTranscript) throws Exception {
        JsonNode config = objectMapper.readTree(pv.getDetectionConfig());
        String type = config.path("type").asText();
        String scope = config.path("scope").asText("BOTH");
        int contextWindow = config.path("contextWindow").asInt(120);

        String targetText = extractScope(fullTranscript, scope);

        return switch (type) {
            case "keyword_absence" -> checkKeywordAbsence(pv, config, targetText, fullTranscript, contextWindow);
            case "keyword_presence" -> checkKeywordPresence(pv, config, targetText, fullTranscript, contextWindow);
            case "pattern_match" -> checkPatternMatch(pv, config, targetText, fullTranscript, contextWindow);
            default -> {
                log.warn("Unknown detection config type '{}' for policy {}", type, pv.getPolicy().getCode());
                yield List.of();
            }
        };
    }

    /**
     * keyword_absence: flags a violation when none of the required phrases appear
     * and a trigger condition (if configured) is present.
     */
    private List<ViolationCandidate> checkKeywordAbsence(PolicyVersion pv, JsonNode config,
                                                          String targetText, String fullTranscript,
                                                          int contextWindow) {
        List<String> requiredPhrases = jsonArrayToList(config.path("requiredPhrases"));
        String lowerTarget = targetText.toLowerCase(Locale.ROOT);

        // Check if any required phrase is present
        boolean anyPresent = requiredPhrases.stream()
                .anyMatch(p -> lowerTarget.contains(p.toLowerCase(Locale.ROOT)));

        if (anyPresent) {
            return List.of(); // Disclosure or required phrase found — compliant
        }

        // Check trigger condition if configured
        JsonNode conditional = config.path("conditional");
        if (!conditional.isMissingNode()) {
            List<String> triggerPhrases = jsonArrayToList(conditional.path("triggerPhrases"));
            String lowerFull = fullTranscript.toLowerCase(Locale.ROOT);
            boolean triggered = triggerPhrases.stream()
                    .anyMatch(t -> lowerFull.contains(t.toLowerCase(Locale.ROOT)));
            if (!triggered) {
                return List.of(); // Trigger condition not met — no violation
            }
        }

        // Required phrase missing
        String evidenceText = "Required phrase(s) not found in transcript: " + requiredPhrases;
        String evidenceContext = extractFirstLines(targetText, 3);

        return List.of(buildViolation(pv,
                "Required phrase missing: " + String.join(", ", requiredPhrases),
                evidenceText, evidenceContext));
    }

    /**
     * keyword_presence: flags a violation when a banned phrase appears.
     */
    private List<ViolationCandidate> checkKeywordPresence(PolicyVersion pv, JsonNode config,
                                                           String targetText, String fullTranscript,
                                                           int contextWindow) {
        List<String> bannedPhrases = jsonArrayToList(config.path("bannedPhrases"));
        String lowerTarget = targetText.toLowerCase(Locale.ROOT);
        List<ViolationCandidate> violations = new ArrayList<>();

        for (String phrase : bannedPhrases) {
            int idx = lowerTarget.indexOf(phrase.toLowerCase(Locale.ROOT));
            if (idx >= 0) {
                // Find the actual original-case match in target text
                String matchedText = targetText.substring(idx, Math.min(idx + phrase.length(), targetText.length()));
                String context = extractContext(targetText, idx, contextWindow);

                violations.add(buildViolation(pv,
                        "Prohibited phrase detected: \"" + phrase + "\"",
                        matchedText,
                        context));
                // Report first match only per policy to avoid flooding
                break;
            }
        }

        return violations;
    }

    /**
     * pattern_match: flags a violation when a regex pattern matches.
     */
    private List<ViolationCandidate> checkPatternMatch(PolicyVersion pv, JsonNode config,
                                                        String targetText, String fullTranscript,
                                                        int contextWindow) {
        List<String> patterns = jsonArrayToList(config.path("patterns"));
        List<ViolationCandidate> violations = new ArrayList<>();

        for (String patternStr : patterns) {
            try {
                Pattern pattern = Pattern.compile(patternStr, Pattern.CASE_INSENSITIVE);
                Matcher matcher = pattern.matcher(targetText);
                if (matcher.find()) {
                    String matched = matcher.group();
                    int start = matcher.start();
                    String context = extractContext(targetText, start, contextWindow);

                    violations.add(buildViolation(pv,
                            "Pattern match: \"" + matched + "\"",
                            matched,
                            context));
                    break; // First match per policy
                }
            } catch (Exception e) {
                log.warn("Invalid pattern '{}' in policy {}: {}", patternStr,
                        pv.getPolicy().getCode(), e.getMessage());
            }
        }

        return violations;
    }

    // ---- Helpers ----

    private String extractScope(String transcript, String scope) {
        if ("BOTH".equals(scope)) {
            return transcript;
        }
        StringBuilder sb = new StringBuilder();
        for (String line : transcript.split("\\n")) {
            String trimmed = line.trim();
            if ("AGENT".equals(scope) && trimmed.toUpperCase(Locale.ROOT).startsWith("AGENT:")) {
                sb.append(trimmed).append("\n");
            } else if ("CUSTOMER".equals(scope) && trimmed.toUpperCase(Locale.ROOT).startsWith("CUSTOMER:")) {
                sb.append(trimmed).append("\n");
            }
        }
        return sb.toString();
    }

    private String extractContext(String text, int matchStart, int windowSize) {
        int from = Math.max(0, matchStart - windowSize);
        int to = Math.min(text.length(), matchStart + windowSize);
        String snippet = text.substring(from, to).replace("\n", " ");
        return (from > 0 ? "..." : "") + snippet + (to < text.length() ? "..." : "");
    }

    private String extractFirstLines(String text, int lines) {
        String[] split = text.split("\\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(lines, split.length); i++) {
            sb.append(split[i]).append("\n");
        }
        return sb.toString().trim();
    }

    private List<String> jsonArrayToList(JsonNode arrayNode) {
        List<String> result = new ArrayList<>();
        if (arrayNode.isArray()) {
            for (JsonNode node : arrayNode) {
                result.add(node.asText());
            }
        }
        return result;
    }

    private ViolationCandidate buildViolation(PolicyVersion pv,
                                               String description,
                                               String evidenceText,
                                               String evidenceContext) {
        return ViolationCandidate.builder()
                .policyVersion(pv)
                .policyCode(pv.getPolicy().getCode())
                .policyName(pv.getName())
                .severity(pv.getSeverity())
                .description(description)
                .evidenceText(evidenceText)
                .evidenceContext(evidenceContext)
                .build();
    }
}
