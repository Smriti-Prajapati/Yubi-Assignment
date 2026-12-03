package com.echo.exception;

import org.springframework.http.HttpStatus;

/**
 * Base application exception. Carry an HTTP status and a client-visible message.
 */
public class EchoException extends RuntimeException {

    private final HttpStatus status;

    public EchoException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public EchoException(String message, HttpStatus status, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }

    // ---- Convenience factory methods ----

    public static EchoException notFound(String resource, Object id) {
        return new EchoException(resource + " not found: " + id, HttpStatus.NOT_FOUND);
    }

    public static EchoException conflict(String message) {
        return new EchoException(message, HttpStatus.CONFLICT);
    }

    public static EchoException badRequest(String message) {
        return new EchoException(message, HttpStatus.BAD_REQUEST);
    }

    public static EchoException forbidden(String message) {
        return new EchoException(message, HttpStatus.FORBIDDEN);
    }
}
