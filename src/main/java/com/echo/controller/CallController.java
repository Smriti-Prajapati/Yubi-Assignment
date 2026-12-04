package com.echo.controller;

import com.echo.dto.request.CallIngestRequest;
import com.echo.dto.response.CallResponse;
import com.echo.dto.response.EvaluationResponse;
import com.echo.service.CallService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@RestController
@RequestMapping("/api/calls")
@RequiredArgsConstructor
public class CallController {

    private final CallService callService;

    @PostMapping
    public ResponseEntity<CallResponse> ingest(@Valid @RequestBody CallIngestRequest request) {
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(callService.ingest(request));
    }

    @Transactional(readOnly = true)
    @GetMapping
    public ResponseEntity<Page<CallResponse>> list(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(callService.listCalls(pageable));
    }

    @Transactional(readOnly = true)
    @GetMapping("/{id}")
    public ResponseEntity<CallResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(callService.getCall(id));
    }

    @Transactional(readOnly = true)
    @GetMapping("/{id}/evaluations")
    public ResponseEntity<List<EvaluationResponse>> evaluations(@PathVariable Long id) {
        return ResponseEntity.ok(callService.getEvaluations(id));
    }

    @PostMapping("/{id}/reprocess")
    public ResponseEntity<CallResponse> reprocess(@PathVariable Long id) {
        return ResponseEntity.ok(callService.reprocess(id));
    }
}

