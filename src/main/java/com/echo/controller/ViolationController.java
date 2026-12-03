package com.echo.controller;

import com.echo.dto.response.ViolationResponse;
import com.echo.entity.Violation;
import com.echo.exception.EchoException;
import com.echo.repository.ViolationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/violations")
@RequiredArgsConstructor
public class ViolationController {

    private final ViolationRepository violationRepository;

    @GetMapping
    public ResponseEntity<Page<ViolationResponse>> list(
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(
                violationRepository.findAll(pageable).map(ViolationResponse::new));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ViolationResponse> get(@PathVariable Long id) {
        Violation violation = violationRepository.findById(id)
                .orElseThrow(() -> EchoException.notFound("Violation", id));
        return ResponseEntity.ok(new ViolationResponse(violation));
    }
}
