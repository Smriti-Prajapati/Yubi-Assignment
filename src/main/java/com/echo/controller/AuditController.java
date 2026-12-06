package com.echo.controller;

import com.echo.entity.AuditLog;
import com.echo.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
public class AuditController {

    private final AuditLogRepository auditLogRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Page<AuditLog>> list(
            @RequestParam(required = false) String action,
            @PageableDefault(size = 50, sort = "timestamp") Pageable pageable) {

        if (StringUtils.hasText(action)) {
            return ResponseEntity.ok(auditLogRepository.findByAction(action, pageable));
        }
        return ResponseEntity.ok(auditLogRepository.findAll(pageable));
    }
}
