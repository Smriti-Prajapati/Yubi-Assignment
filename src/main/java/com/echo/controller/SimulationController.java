package com.echo.controller;

import com.echo.dto.request.SimulationRequest;
import com.echo.dto.response.CallResponse;
import com.echo.simulation.SimulationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/simulation")
@RequiredArgsConstructor
public class SimulationController {

    private final SimulationService simulationService;

    @PostMapping("/calls")
    public ResponseEntity<List<CallResponse>> simulate(@Valid @RequestBody SimulationRequest request) {
        List<CallResponse> results = simulationService.simulate(
                request.getScenarioType(), request.getCount(), request.getAgentId());
        return ResponseEntity.ok(results);
    }

    @PostMapping("/bulk")
    public ResponseEntity<Map<String, Object>> bulk(@RequestParam(defaultValue = "50") int count) {
        List<CallResponse> results = simulationService.simulateBulk(count);
        return ResponseEntity.ok(Map.of(
                "submitted", results.size(),
                "message", "Calls queued for evaluation"
        ));
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(Map.of(
                "simulationEnabled", true,
                "availableScenarios", com.echo.simulation.ScenarioType.values()
        ));
    }
}
