package com.vocabverse.common;

import org.springframework.http.HttpStatus;

public enum ErrorCode {

    INTERNAL_SERVER_ERROR("INTERNAL_SERVER_ERROR", "Unexpected server error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_INPUT("INVALID_INPUT", "Invalid input", HttpStatus.BAD_REQUEST),
    VALIDATION_ERROR("VALIDATION_ERROR", "Validation failed", HttpStatus.BAD_REQUEST),
    ACCESS_DENIED("ACCESS_DENIED", "Access denied", HttpStatus.FORBIDDEN),
    UNAUTHORIZED("UNAUTHORIZED", "Unauthorized", HttpStatus.UNAUTHORIZED),
    AUTH_INVALID_CREDENTIAL("AUTH_INVALID_CREDENTIAL", "Invalid email or password", HttpStatus.UNAUTHORIZED),
    AUTH_EMAIL_ALREADY_EXISTS("AUTH_EMAIL_ALREADY_EXISTS", "Email already exists", HttpStatus.CONFLICT),
    REFRESH_TOKEN_INVALID("REFRESH_TOKEN_INVALID", "Refresh token is invalid", HttpStatus.UNAUTHORIZED),
    REFRESH_TOKEN_EXPIRED("REFRESH_TOKEN_EXPIRED", "Refresh token has expired", HttpStatus.UNAUTHORIZED),
    REFRESH_TOKEN_REVOKED("REFRESH_TOKEN_REVOKED", "Refresh token has been revoked", HttpStatus.UNAUTHORIZED),
    USER_NOT_FOUND("USER_NOT_FOUND", "User not found", HttpStatus.NOT_FOUND),
    COLLECTION_NOT_FOUND("COLLECTION_NOT_FOUND", "Collection not found", HttpStatus.NOT_FOUND),
    PUBLIC_COLLECTION_NOT_FOUND("PUBLIC_COLLECTION_NOT_FOUND", "Public collection not found", HttpStatus.NOT_FOUND),
    COLLECTION_NOT_PUBLIC("COLLECTION_NOT_PUBLIC", "Collection is not public", HttpStatus.NOT_FOUND),
    INVALID_REVIEW_INTERVALS("INVALID_REVIEW_INTERVALS", "Review intervals are invalid", HttpStatus.BAD_REQUEST),
    VOCABULARY_NOT_FOUND("VOCABULARY_NOT_FOUND", "Vocabulary not found", HttpStatus.NOT_FOUND),
    DUPLICATE_WORD("DUPLICATE_WORD", "Word already exists in the collection", HttpStatus.CONFLICT),
    DICTIONARY_WORD_NOT_FOUND("DICTIONARY_WORD_NOT_FOUND", "Dictionary word not found", HttpStatus.NOT_FOUND),
    QUIZ_SESSION_NOT_FOUND("QUIZ_SESSION_NOT_FOUND", "Quiz session not found", HttpStatus.NOT_FOUND),
    QUIZ_QUESTION_NOT_FOUND("QUIZ_QUESTION_NOT_FOUND", "Quiz question not found in session", HttpStatus.NOT_FOUND),
    QUIZ_SESSION_COMPLETED("QUIZ_SESSION_COMPLETED", "Quiz session is already completed", HttpStatus.CONFLICT);

    private final String code;
    private final String message;
    private final HttpStatus httpStatus;

    ErrorCode(String code, String message, HttpStatus httpStatus) {
        this.code = code;
        this.message = message;
        this.httpStatus = httpStatus;
    }

    public String getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }
}
