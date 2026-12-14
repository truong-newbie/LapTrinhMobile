package com.vocabverse.collection.controller;

import com.vocabverse.collection.dto.CollectionDtos.CollectionResponse;
import com.vocabverse.collection.service.CollectionService;
import com.vocabverse.common.ApiResponse;
import com.vocabverse.common.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/public/collections")
@RequiredArgsConstructor
public class PublicCollectionController {

    private final CollectionService collectionService;

    @GetMapping
    public ApiResponse<PageResponse<CollectionResponse>> listPublic(
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.success(collectionService.getPublicCollections(pageable, q));
    }

    @GetMapping("/{collectionId}")
    public ApiResponse<CollectionResponse> getPublicDetail(@PathVariable String collectionId) {
        return ApiResponse.success(collectionService.getPublicCollectionDetail(collectionId));
    }

    @PostMapping("/{collectionId}/clone")
    public ApiResponse<CollectionResponse> clonePublic(@PathVariable String collectionId) {
        return ApiResponse.success(collectionService.clonePublicCollection(collectionId));
    }
}
