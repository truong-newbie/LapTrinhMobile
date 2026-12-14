package com.vocabverse.vocabulary.controller;

import com.vocabverse.common.ApiResponse;
import com.vocabverse.common.PageResponse;
import com.vocabverse.vocabulary.dto.VocabularyDtos.VocabularyResponse;
import com.vocabverse.vocabulary.entity.VocabularySource;
import com.vocabverse.vocabulary.service.VocabularyService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/collections/{collectionId}/vocabularies")
@RequiredArgsConstructor
public class CollectionVocabularyController {

    private final VocabularyService vocabularyService;

    @GetMapping
    public ApiResponse<PageResponse<VocabularyResponse>> listInCollection(
            @PathVariable String collectionId,
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) VocabularySource source
    ) {
        return ApiResponse.success(vocabularyService.listByCollection(collectionId, pageable, q, source));
    }

    @PostMapping("/{vocabularyId}")
    public ApiResponse<VocabularyResponse> addToCollection(
            @PathVariable String collectionId,
            @PathVariable String vocabularyId
    ) {
        return ApiResponse.success(vocabularyService.addToCollection(collectionId, vocabularyId));
    }

    @DeleteMapping("/{vocabularyId}")
    public ApiResponse<Void> removeFromCollection(
            @PathVariable String collectionId,
            @PathVariable String vocabularyId
    ) {
        vocabularyService.removeFromCollection(collectionId, vocabularyId);
        return ApiResponse.success("Removed from collection", null);
    }
}
