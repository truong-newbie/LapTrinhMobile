package com.vocabverse.review.controller;

import com.vocabverse.common.ApiResponse;
import com.vocabverse.common.PageResponse;
import com.vocabverse.review.dto.ReviewDtos.DueCountResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewAnswerRequest;
import com.vocabverse.review.dto.ReviewDtos.ReviewAnswerResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewCompleteRequest;
import com.vocabverse.review.dto.ReviewDtos.ReviewCompleteResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewHistoryEntry;
import com.vocabverse.review.dto.ReviewDtos.ReviewQueueResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewStatsResponse;
import com.vocabverse.review.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/review")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/queue")
    public ApiResponse<ReviewQueueResponse> getQueue(
            @RequestParam(required = false) String collectionId,
            @RequestParam(defaultValue = "20") int limit
    ) {
        return ApiResponse.success(reviewService.getQueue(collectionId, limit));
    }

    @PostMapping("/answer")
    public ApiResponse<ReviewAnswerResponse> submitAnswer(@Valid @RequestBody ReviewAnswerRequest request) {
        return ApiResponse.success(reviewService.submitAnswer(request));
    }

    @PostMapping("/complete")
    public ApiResponse<ReviewCompleteResponse> completeSession(@RequestBody ReviewCompleteRequest request) {
        return ApiResponse.success(reviewService.completeSession(request));
    }

    @GetMapping("/stats")
    public ApiResponse<ReviewStatsResponse> getStats() {
        return ApiResponse.success(reviewService.getStats());
    }

    @GetMapping("/history")
    public ApiResponse<PageResponse<ReviewHistoryEntry>> getHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return ApiResponse.success(reviewService.getHistory(page, size));
    }

    @GetMapping("/due-count")
    public ApiResponse<DueCountResponse> getDueCount() {
        return ApiResponse.success(reviewService.getDueCount());
    }
}
