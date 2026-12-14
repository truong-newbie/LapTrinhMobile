package com.vocabverse.dictionary.service;

import com.vocabverse.common.BusinessException;
import com.vocabverse.common.ErrorCode;
import com.vocabverse.dictionary.dto.DictionaryWordResponse;
import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularyExample;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
@RequiredArgsConstructor
public class DictionaryService {

    private final RestClient dictionaryRestClient;
    private final VocabularyRepository vocabularyRepository;

    public DictionaryWordResponse search(String rawWord) {
        if (rawWord == null || rawWord.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "Word query parameter is required");
        }
        String normalized = rawWord.trim().toLowerCase();
        Optional<VocabularyEntity> localMatch = vocabularyRepository
                .findFirstByNormalizedWordOrderByUpdatedAtDesc(normalized);

        try {
            List<Map<String, Object>> payload = dictionaryRestClient.get()
                    .uri("/{word}", normalized)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (payload != null && !payload.isEmpty()) {
                return mapExternalEntry(
                        payload.get(0),
                        normalized,
                        localMatch.map(VocabularyEntity::getMeaningVi).orElse(null)
                );
            }
        } catch (Exception ignored) {
            // Fall through to SQLite local dictionary lookup when offline or external 404
        }

        return localMatch
                .map(v -> new DictionaryWordResponse(
                        v.getWord(),
                        v.getNormalizedWord(),
                        v.getPhonetic(),
                        v.getAudioUrl(),
                        v.getPartOfSpeech(),
                        v.getMeaningVi(),
                        v.getMeaningEn(),
                        v.getSynonyms(),
                        v.getAntonyms(),
                        v.getExamples()
                ))
                .orElseThrow(() -> new BusinessException(ErrorCode.DICTIONARY_WORD_NOT_FOUND));
    }

    @SuppressWarnings("unchecked")
    private DictionaryWordResponse mapExternalEntry(
            Map<String, Object> entry,
            String normalized,
            String localMeaningVi
    ) {
        String word = stringOrNull(entry.get("word"));
        String phonetic = stringOrNull(entry.get("phonetic"));
        String audioUrl = null;

        Object phoneticsObj = entry.get("phonetics");
        if (phoneticsObj instanceof List<?> phoneticsList) {
            for (Object item : phoneticsList) {
                if (item instanceof Map<?, ?> pMap) {
                    if (phonetic == null) {
                        phonetic = stringOrNull(pMap.get("text"));
                    }
                    if (audioUrl == null) {
                        audioUrl = stringOrNull(pMap.get("audio"));
                    }
                }
            }
        }

        String partOfSpeech = null;
        String meaningEn = null;
        Set<String> synonyms = new LinkedHashSet<>();
        Set<String> antonyms = new LinkedHashSet<>();
        List<VocabularyExample> examples = new ArrayList<>();

        Object meaningsObj = entry.get("meanings");
        if (meaningsObj instanceof List<?> meaningsList) {
            for (Object mObj : meaningsList) {
                if (!(mObj instanceof Map<?, ?> mMap)) {
                    continue;
                }
                if (partOfSpeech == null) {
                    partOfSpeech = stringOrNull(mMap.get("partOfSpeech"));
                }
                addStrings(synonyms, mMap.get("synonyms"));
                addStrings(antonyms, mMap.get("antonyms"));

                Object defsObj = mMap.get("definitions");
                if (defsObj instanceof List<?> defsList) {
                    for (Object dObj : defsList) {
                        if (!(dObj instanceof Map<?, ?> dMap)) {
                            continue;
                        }
                        if (meaningEn == null) {
                            meaningEn = stringOrNull(dMap.get("definition"));
                        }
                        String ex = stringOrNull(dMap.get("example"));
                        if (ex != null && examples.size() < 3) {
                            examples.add(new VocabularyExample(ex, ""));
                        }
                        addStrings(synonyms, dMap.get("synonyms"));
                        addStrings(antonyms, dMap.get("antonyms"));
                    }
                }
            }
        }

        return new DictionaryWordResponse(
                word != null ? word : normalized,
                normalized,
                phonetic,
                audioUrl,
                partOfSpeech,
                localMeaningVi,
                meaningEn,
                new ArrayList<>(synonyms),
                new ArrayList<>(antonyms),
                examples
        );
    }

    private static String stringOrNull(Object value) {
        if (value == null) {
            return null;
        }
        String s = String.valueOf(value).trim();
        return s.isEmpty() ? null : s;
    }

    private static void addStrings(Set<String> target, Object sourceList) {
        if (sourceList instanceof List<?> items) {
            for (Object item : items) {
                String s = stringOrNull(item);
                if (s != null && target.size() < 8) {
                    target.add(s);
                }
            }
        }
    }
}
