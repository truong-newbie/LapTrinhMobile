package com.vocabverse.vocabulary.controller;

import com.vocabverse.common.ApiResponse;
import com.vocabverse.common.PageResponse;
import com.vocabverse.vocabulary.dto.VocabularyDtos.CreateVocabularyRequest;
import com.vocabverse.vocabulary.dto.VocabularyDtos.UpdateVocabularyRequest;
import com.vocabverse.vocabulary.dto.VocabularyDtos.VocabularyResponse;
import com.vocabverse.vocabulary.entity.VocabularySource;
import com.vocabverse.vocabulary.service.VocabularyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/vocabularies")
@RequiredArgsConstructor
public class VocabularyController {

    private final VocabularyService vocabularyService;

    @GetMapping
    public ApiResponse<PageResponse<VocabularyResponse>> list(
            @PageableDefault(size = 10) Pageable pageable,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) VocabularySource source
    ) {
        return ApiResponse.success(vocabularyService.listMine(pageable, q, source));
    }

    @GetMapping("/{vocabularyId}")
    public ApiResponse<VocabularyResponse> detail(@PathVariable String vocabularyId) {
        return ApiResponse.success(vocabularyService.getDetail(vocabularyId));
    }

    @PostMapping
    public ApiResponse<VocabularyResponse> create(@Valid @RequestBody CreateVocabularyRequest request) {
        return ApiResponse.success(vocabularyService.create(request));
    }

    @PutMapping("/{vocabularyId}")
    public ApiResponse<VocabularyResponse> update(
            @PathVariable String vocabularyId,
            @Valid @RequestBody UpdateVocabularyRequest request
    ) {
        return ApiResponse.success(vocabularyService.update(vocabularyId, request));
    }

    @DeleteMapping("/{vocabularyId}")
    public ApiResponse<Void> delete(@PathVariable String vocabularyId) {
        vocabularyService.delete(vocabularyId);
        return ApiResponse.success("Delete vocabulary successfully", null);
    }
}
