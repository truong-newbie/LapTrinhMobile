package com.vocabverse.common;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Collections;
import java.util.List;

public final class JsonConverters {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private JsonConverters() {
    }

    public static <T> String toJson(T value) {
        try {
            return MAPPER.writeValueAsString(value);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize JSON column", ex);
        }
    }

    public static <T> T fromJson(String json, TypeReference<T> typeRef, T fallback) {
        if (json == null || json.isBlank()) {
            return fallback;
        }
        try {
            return MAPPER.readValue(json, typeRef);
        } catch (Exception ex) {
            return fallback;
        }
    }

    @Converter
    public static class StringListConverter implements AttributeConverter<List<String>, String> {
        @Override
        public String convertToDatabaseColumn(List<String> attribute) {
            return toJson(attribute == null ? Collections.emptyList() : attribute);
        }

        @Override
        public List<String> convertToEntityAttribute(String dbData) {
            return fromJson(dbData, new TypeReference<>() {}, Collections.emptyList());
        }
    }

    @Converter
    public static class IntegerListConverter implements AttributeConverter<List<Integer>, String> {
        @Override
        public String convertToDatabaseColumn(List<Integer> attribute) {
            return toJson(attribute == null ? Collections.emptyList() : attribute);
        }

        @Override
        public List<Integer> convertToEntityAttribute(String dbData) {
            return fromJson(dbData, new TypeReference<>() {}, Collections.emptyList());
        }
    }
}
