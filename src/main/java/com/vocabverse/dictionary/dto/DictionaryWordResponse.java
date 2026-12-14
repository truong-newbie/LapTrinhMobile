package com.vocabverse.dictionary.dto;

import com.vocabverse.vocabulary.entity.VocabularyExample;
import java.util.List;

public record DictionaryWordResponse(
        String word,
        String normalizedWord,
        String phonetic,
        String audioUrl,
        String partOfSpeech,
        String meaningVi,
        String meaningEn,
        List<String> synonyms,
        List<String> antonyms,
        List<VocabularyExample> examples
) {
}
