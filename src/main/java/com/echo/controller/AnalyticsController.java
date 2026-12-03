package com.echo.controller;

import com.echo.dto.response.AnalyticsOverviewResponse;
import com.echo.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewResponse> overview() {
        return ResponseEntity.ok(analyticsService.overview());
    }

    @GetMapping("/violations")
    public ResponseEntity<List<Map<String, Object>>> violationsByPolicy() {
        return ResponseEntity.ok(analyticsService.violationsByPolicy());
    }

    @GetMapping("/violations/severity")
    public ResponseEntity<List<Map<String, Object>>> violationsBySeverity() {
        return ResponseEntity.ok(analyticsService.violationsBySeverity());
    }
}
