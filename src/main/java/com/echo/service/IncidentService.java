package com.echo.service;

import com.echo.dto.request.IncidentStatusRequest;
import com.echo.dto.response.IncidentResponse;
import com.echo.entity.Call;
import com.echo.entity.Evaluation;
import com.echo.evaluation.ViolationCandidate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

/**
 * Incident management interface.
 * Defined in the service package so EvaluationPipeline (also in service) can depend on it
 * without a circular package dependency on the incident package.
 */
public interface IncidentService {

    void createIfNeeded(Call call, Evaluation evaluation, List<ViolationCandidate> violations);

    Page<IncidentResponse> listIncidents(Pageable pageable);

    IncidentResponse getIncident(Long id);

    IncidentResponse updateStatus(Long id, IncidentStatusRequest request, String userEmail);

    IncidentResponse assign(Long id, Long userId, String userEmail);

    IncidentResponse addNote(Long id, String note, String userEmail);
}
