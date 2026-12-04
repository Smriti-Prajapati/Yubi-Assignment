package com.echo.controller;

import com.echo.dto.request.IncidentStatusRequest;
import com.echo.dto.response.IncidentResponse;
import com.echo.service.IncidentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@RestController
@RequestMapping("/api/incidents")
@RequiredArgsConstructor
public class IncidentController {

    private final IncidentService incidentService;

    @Transactional(readOnly = true)
    @GetMapping
    public ResponseEntity<Page<IncidentResponse>> list(
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(incidentService.listIncidents(pageable));
    }

    @Transactional(readOnly = true)
    @GetMapping("/{id}")
    public ResponseEntity<IncidentResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(incidentService.getIncident(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<IncidentResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody IncidentStatusRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(incidentService.updateStatus(id, request, userDetails.getUsername()));
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<IncidentResponse> assign(
            @PathVariable Long id,
            @RequestBody Map<String, Long> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        Long userId = body.get("userId");
        return ResponseEntity.ok(incidentService.assign(id, userId, userDetails.getUsername()));
    }

    @PostMapping("/{id}/notes")
    public ResponseEntity<IncidentResponse> addNote(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(incidentService.addNote(id, body.get("note"), userDetails.getUsername()));
    }
}

