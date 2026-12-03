package com.echo.simulation;

import com.echo.dto.request.CallIngestRequest;
import com.echo.dto.response.CallResponse;
import com.echo.service.CallService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SimulationService {

    private final CallService callService;
    private final TranscriptGenerator transcriptGenerator;

    private static final Random RANDOM = new Random();
    private static final String[] AGENT_IDS = {
            "AGENT-001", "AGENT-002", "AGENT-003", "AGENT-004", "AGENT-005",
            "AGENT-006", "AGENT-007", "AGENT-008", "AGENT-009", "AGENT-010"
    };
    private static final String[] CHANNELS = { "PHONE", "IVR", "CHATBOT", "VIDEO" };

    public List<CallResponse> simulate(String scenarioTypeName, int count, String agentId) {
        ScenarioType scenario = resolveScenario(scenarioTypeName);
        List<CallResponse> results = new ArrayList<>();

        for (int i = 0; i < count; i++) {
            try {
                CallIngestRequest request = buildRequest(scenario, agentId);
                CallResponse response = callService.ingest(request);
                results.add(response);
            } catch (Exception e) {
                log.warn("Simulation call {} failed: {}", i, e.getMessage());
            }
        }

        log.info("Simulated {} calls with scenario={}", results.size(), scenario);
        return results;
    }

    public List<CallResponse> simulateBulk(int total) {
        ScenarioType[] scenarios = ScenarioType.values();
        // Skip EMPTY_TRANSCRIPT for bulk simulation — it's a special edge case
        ScenarioType[] bulkScenarios = Arrays.stream(scenarios)
                .filter(s -> s != ScenarioType.EMPTY_TRANSCRIPT)
                .toArray(ScenarioType[]::new);

        List<CallResponse> results = new ArrayList<>();
        for (int i = 0; i < total; i++) {
            ScenarioType scenario = bulkScenarios[i % bulkScenarios.length];
            try {
                CallIngestRequest request = buildRequest(scenario, null);
                results.add(callService.ingest(request));
            } catch (Exception e) {
                log.warn("Bulk simulation call {} failed: {}", i, e.getMessage());
            }
        }
        return results;
    }

    private CallIngestRequest buildRequest(ScenarioType scenario, String agentId) {
        CallIngestRequest req = new CallIngestRequest();
        req.setExternalCallId("SIM-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
        req.setAgentId(agentId != null ? agentId : AGENT_IDS[RANDOM.nextInt(AGENT_IDS.length)]);
        req.setCustomerId("CUST-" + (1000 + RANDOM.nextInt(9000)));
        req.setCalledAt(Instant.now().minus(RANDOM.nextInt(48), ChronoUnit.HOURS));
        req.setDurationSeconds(60 + RANDOM.nextInt(600));
        req.setChannel(CHANNELS[RANDOM.nextInt(CHANNELS.length)]);
        req.setTranscript(transcriptGenerator.generate(scenario));
        req.setSynthetic(true);
        return req;
    }

    private ScenarioType resolveScenario(String name) {
        if (name == null || name.isBlank()) {
            // Random scenario for variety
            ScenarioType[] values = ScenarioType.values();
            return values[RANDOM.nextInt(values.length)];
        }
        try {
            return ScenarioType.valueOf(name.toUpperCase());
        } catch (IllegalArgumentException e) {
            return ScenarioType.COMPLIANT;
        }
    }
}
