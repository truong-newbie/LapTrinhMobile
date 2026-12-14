package com.vocabverse.review.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "review_histories")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewHistoryEntity {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Column(name = "vocabulary_id", nullable = false, length = 36)
    private String vocabularyId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReviewResult result;

    @Column(nullable = false)
    private int quality;

    @Column(name = "elapsed_ms", nullable = false)
    private long elapsedMs;

    @Column(name = "reviewed_at", nullable = false)
    private Instant reviewedAt;

    @Column(name = "review_date", nullable = false, length = 10)
    private String reviewDate;

    @PrePersist
    public void prePersist() {
        if (id == null || id.isBlank()) {
            id = UUID.randomUUID().toString();
        }
        if (reviewedAt == null) {
            reviewedAt = Instant.now();
        }
    }
}
