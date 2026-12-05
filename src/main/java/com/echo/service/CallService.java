package com.echo.service;

import com.echo.audit.AuditLogger;
import com.echo.dto.request.CallIngestRequest;
import com.echo.dto.response.CallResponse;
import com.echo.dto.response.EvaluationResponse;
import com.echo.dto.response.ViolationResponse;
import com.echo.entity.Call;
import com.echo.entity.Conversation;
import com.echo.entity.Evaluation;
import com.echo.exception.EchoException;
import com.echo.messaging.EvaluationPublisher;
import com.echo.repository.CallRepository;
import com.echo.repository.ConversationRepository;
import com.echo.repository.EvaluationRepository;
import com.echo.repository.ViolationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class CallService {

    private final CallRepository callRepository;
    private final ConversationRepository conversationRepository;
    private final EvaluationRepository evaluationRepository;
    private final ViolationRepository violationRepository;
    private final IdempotencyService idempotencyService;
    private final EvaluationPublisher evaluationPublisher;
    private final AuditLogger auditLogger;

    @Transactional
    public CallResponse ingest(CallIngestRequest request) {
        String externalId = request.getExternalCallId();

        // Redis fast-path check
        if (!idempotencyService.tryRegister(externalId)) {
            log.debug("Duplicate call rejected by Redis cache: {}", externalId);
            throw EchoException.conflict("Call with externalCallId '" + externalId + "' already exists");
        }

        Call call;
        try {
            call = new Call();
            call.setExternalCallId(externalId);
            call.setAgentId(request.getAgentId());
            call.setCustomerId(request.getCustomerId());
            call.setCalledAt(request.getCalledAt());
            call.setDurationSeconds(request.getDurationSeconds());
            call.setChannel(request.getChannel());
            call.setStatus(Call.CallStatus.PENDING);
            call.setSynthetic(request.isSynthetic());
            call = callRepository.save(call);

            Conversation conversation = new Conversation();
            conversation.setCall(call);
            conversation.setTranscript(request.getTranscript());
            conversationRepository.save(conversation);

        } catch (DataIntegrityViolationException e) {
            // DB unique constraint catches race conditions not caught by Redis
            log.debug("Duplicate call rejected by DB constraint: {}", externalId);
            throw EchoException.conflict("Call with externalCallId '" + externalId + "' already exists");
        }

        // Update status to QUEUED and publish
        call.setStatus(Call.CallStatus.QUEUED);
        callRepository.save(call);
        evaluationPublisher.publish(call);

        auditLogger.logCallIngested(String.valueOf(call.getId()), externalId, call.getAgentId());

        log.info("Ingested call {} (externalId={})", call.getId(), externalId);
        return new CallResponse(call);
    }

    @Transactional(readOnly = true)
    public Page<CallResponse> listCalls(Pageable pageable) {
        return callRepository.findAll(pageable).map(call -> {
            CallResponse response = new CallResponse(call);
            evaluationRepository.findTopByCallIdOrderByCreatedAtDesc(call.getId())
                    .ifPresent(eval -> {
                        response.withEvaluation(eval.getRiskScore(), eval.getRiskLevel().name(), eval.getViolationCount());
                        // Get the highest severity violation for this call
                        if (eval.getViolationCount() > 0) {
                            var severities = violationRepository.findMaxSeverityForCall(
                                    call.getId(), org.springframework.data.domain.PageRequest.of(0, 1));
                            if (!severities.isEmpty()) {
                                response.withMaxSeverity(severities.get(0).name());
                            }
                        }
                    });
            return response;
        });
    }

    @Transactional(readOnly = true)
    public CallResponse getCall(Long id) {
        Call call = findById(id);
        CallResponse response = new CallResponse(call);
        evaluationRepository.findTopByCallIdOrderByCreatedAtDesc(id)
                .ifPresent(eval -> response.withEvaluation(
                        eval.getRiskScore(), eval.getRiskLevel().name(), eval.getViolationCount()));
        return response;
    }

    @Transactional(readOnly = true)
    public List<EvaluationResponse> getEvaluations(Long callId) {
        findById(callId);
        return evaluationRepository.findByCallId(callId).stream()
                .map(eval -> {
                    List<ViolationResponse> violations = violationRepository
                            .findByEvaluationId(eval.getId())
                            .stream().map(ViolationResponse::new).toList();
                    return new EvaluationResponse(eval).withViolations(violations);
                })
                .toList();
    }

    @Transactional
    public CallResponse reprocess(Long callId) {
        Call call = findById(callId);
        if (call.getStatus() == Call.CallStatus.QUEUED || call.getStatus() == Call.CallStatus.EVALUATING) {
            throw EchoException.conflict("Call is currently being processed");
        }
        call.setStatus(Call.CallStatus.QUEUED);
        callRepository.save(call);
        evaluationPublisher.publish(call);
        log.info("Requeued call {} for reprocessing", callId);
        return new CallResponse(call);
    }

    private Call findById(Long id) {
        return callRepository.findById(id)
                .orElseThrow(() -> EchoException.notFound("Call", id));
    }
}
