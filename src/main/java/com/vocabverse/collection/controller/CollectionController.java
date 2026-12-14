package com.vocabverse.collection.controller;

import com.vocabverse.collection.dto.CollectionDtos.CollectionResponse;
import com.vocabverse.collection.dto.CollectionDtos.CollectionReviewSettingResponse;
import com.vocabverse.collection.dto.CollectionDtos.CreateCollectionRequest;
import com.vocabverse.collection.dto.CollectionDtos.UpdateCollectionRequest;
import com.vocabverse.collection.dto.CollectionDtos.UpdateCollectionReviewSettingRequest;
import com.vocabverse.collection.service.CollectionService;
import com.vocabverse.common.ApiResponse;
import com.vocabverse.common.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/collections")
@RequiredArgsConstructor
public class CollectionController {

    private final CollectionService collectionService;

    @PostMapping
    public ApiResponse<CollectionResponse> createCollection(@Valid @RequestBody CreateCollectionRequest request) {
        return ApiResponse.success(collectionService.createCollection(request));
    }

    @GetMapping
    public ApiResponse<PageResponse<CollectionResponse>> getCollections(
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.success(collectionService.getMyCollections(pageable, q));
    }

    @GetMapping("/my")
    public ApiResponse<PageResponse<CollectionResponse>> getMyCollections(
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.success(collectionService.getMyCollections(pageable, q));
    }

    @GetMapping("/{collectionId}")
    public ApiResponse<CollectionResponse> getCollectionDetail(@PathVariable String collectionId) {
        return ApiResponse.success(collectionService.getCollectionDetail(collectionId));
    }

    @PutMapping("/{collectionId}")
    public ApiResponse<CollectionResponse> updateCollection(
            @PathVariable String collectionId,
            @Valid @RequestBody UpdateCollectionRequest request
    ) {
        return ApiResponse.success(collectionService.updateCollection(collectionId, request));
    }

    @DeleteMapping("/{collectionId}")
    public ApiResponse<Void> deleteCollection(@PathVariable String collectionId) {
        collectionService.deleteCollection(collectionId);
        return ApiResponse.success("Delete collection successfully", null);
    }

    @GetMapping("/{collectionId}/review-settings")
    public ApiResponse<CollectionReviewSettingResponse> getReviewSettings(@PathVariable String collectionId) {
        return ApiResponse.success(collectionService.getReviewSettings(collectionId));
    }

    @PutMapping("/{collectionId}/review-settings")
    public ApiResponse<CollectionReviewSettingResponse> putReviewSettings(
            @PathVariable String collectionId,
            @RequestBody UpdateCollectionReviewSettingRequest request
    ) {
        return ApiResponse.success(collectionService.updateReviewSettings(collectionId, request));
    }

    @PatchMapping("/{collectionId}/review-settings")
    public ApiResponse<CollectionReviewSettingResponse> patchReviewSettings(
            @PathVariable String collectionId,
            @RequestBody UpdateCollectionReviewSettingRequest request
    ) {
        return ApiResponse.success(collectionService.updateReviewSettings(collectionId, request));
    }

    @PostMapping("/{collectionId}/review-settings/disable")
    public ApiResponse<CollectionReviewSettingResponse> disableReviewSettings(@PathVariable String collectionId) {
        return ApiResponse.success(collectionService.disableReviewSettings(collectionId));
    }

    @PostMapping("/{collectionId}/review-settings/reset")
    public ApiResponse<CollectionReviewSettingResponse> resetReviewSettings(@PathVariable String collectionId) {
        return ApiResponse.success(collectionService.resetReviewSettings(collectionId));
    }
}
