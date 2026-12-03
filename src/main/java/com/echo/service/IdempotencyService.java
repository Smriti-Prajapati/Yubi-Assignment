package com.echo.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Provides fast idempotency checks using Redis.
 *
 * Redis is a first-line cache: it prevents duplicate work before hitting the database.
 * The database's unique constraint on external_call_id provides the safety net
 * if the Redis entry has expired or Redis is temporarily unavailable.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class IdempotencyService {

    private static final String KEY_PREFIX = "echo:idempotency:";

    private final RedisTemplate<String, String> redisTemplate;

    @Value("${echo.idempotency.ttl-seconds:86400}")
    private long ttlSeconds;

    /**
     * Returns true if this key was not already registered (i.e., first time seen).
     * Sets the key atomically so concurrent requests for the same key
     * result in only one returning true.
     */
    public boolean tryRegister(String idempotencyKey) {
        String redisKey = KEY_PREFIX + idempotencyKey;
        try {
            Boolean set = redisTemplate.opsForValue()
                    .setIfAbsent(redisKey, "1", Duration.ofSeconds(ttlSeconds));
            return Boolean.TRUE.equals(set);
        } catch (Exception e) {
            // Redis is unavailable — fall through to database constraint
            log.warn("Redis unavailable for idempotency check on key={}: {}", idempotencyKey, e.getMessage());
            return true; // Optimistically allow; DB constraint catches true duplicates
        }
    }

    public boolean isRegistered(String idempotencyKey) {
        String redisKey = KEY_PREFIX + idempotencyKey;
        try {
            return Boolean.TRUE.equals(redisTemplate.hasKey(redisKey));
        } catch (Exception e) {
            log.warn("Redis unavailable for key check: {}", e.getMessage());
            return false;
        }
    }
}
