package com.vocabverse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class CoreFiveFeaturesIntegrationTest {

    private static Path tempDb;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeAll
    static void initDbPath() throws IOException {
        tempDb = Files.createTempFile("vocabverse-sqlite-test-", ".db");
        tempDb.toFile().deleteOnExit();
    }

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> "jdbc:sqlite:" + tempDb.toAbsolutePath() + "?foreign_keys=on&busy_timeout=5000");
        registry.add("dictionary.api.base-url", () -> "http://127.0.0.1:1/unreachable-dictionary");
    }

    @Test
    void fullCoreFiveFeaturesFlowWorksOnSqlite() throws Exception {
        // 0. Unauthenticated request returns 401
        mockMvc.perform(get("/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("UNAUTHORIZED"));

        // 1. Register + Login + Profile + Password + Notifications
        String email = "student@vocabverse.local";
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "secret123",
                                "fullName", "Sinh Vien"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(email));

        MvcResult loginRes = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "secret123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        JsonNode loginData = objectMapper.readTree(loginRes.getResponse().getContentAsString()).path("data");
        String accessToken = loginData.path("accessToken").asText();
        String refreshToken = loginData.path("refreshToken").asText();

        mockMvc.perform(patch("/users/me")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Sinh Vien Cap Nhat"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Sinh Vien Cap Nhat"));

        mockMvc.perform(put("/users/me/notifications")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reviewReminders", false,
                                "streakReminders", true,
                                "roleplayReminders", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reviewReminders").value(false));

        // 2. Public collection list + clone
        MvcResult publicRes = mockMvc.perform(get("/public/collections"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items").isArray())
                .andReturn();
        String publicId = objectMapper.readTree(publicRes.getResponse().getContentAsString())
                .path("data").path("items").get(0).path("id").asText();

        MvcResult cloneRes = mockMvc.perform(post("/public/collections/" + publicId + "/clone")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.visibility").value("PRIVATE"))
                .andReturn();
        String clonedId = objectMapper.readTree(cloneRes.getResponse().getContentAsString())
                .path("data").path("id").asText();
        assertThat(clonedId).isNotBlank();

        // Create + Update custom collection
        MvcResult colRes = mockMvc.perform(post("/collections")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Do An Tot Nghiep",
                                "description", "Tu vung chuyen nganh",
                                "visibility", "PRIVATE"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String collectionId = objectMapper.readTree(colRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        mockMvc.perform(put("/collections/" + collectionId)
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "Do An Mobile SQLite"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("Do An Mobile SQLite"));

        // 3. Create vocabulary + duplicate rejection + search + update
        MvcResult vocabRes = mockMvc.perform(post("/vocabularies")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "word", "persistence",
                                "phonetic", "/pərˈsɪstəns/",
                                "partOfSpeech", "noun",
                                "meaningVi", "lưu trữ bền vững",
                                "meaningEn", "continued or prolonged existence",
                                "collectionIds", List.of(collectionId)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.source").value("MANUAL"))
                .andReturn();
        String vocabId = objectMapper.readTree(vocabRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Duplicate word in same collection returns 409
        mockMvc.perform(post("/vocabularies")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "word", "persistence",
                                "meaningVi", "trùng lặp",
                                "collectionIds", List.of(collectionId)
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("DUPLICATE_WORD"));

        mockMvc.perform(get("/collections/" + collectionId + "/vocabularies")
                        .param("q", "persist")
                        .param("source", "MANUAL")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(1));

        // 4. Dictionary lookup falls back to SQLite seamlessly
        mockMvc.perform(get("/dictionary/search")
                        .param("word", "resilient")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.word").value("resilient"))
                .andExpect(jsonPath("$.data.meaningVi").isNotEmpty());

        // 5a. SM-2 Review flow
        mockMvc.perform(get("/review/queue")
                        .param("collectionId", collectionId)
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalScheduled").value(1));

        mockMvc.perform(post("/review/answer")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "vocabularyId", vocabId,
                                "quality", 4,
                                "elapsedMs", 1500
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.result").value("GOOD"))
                .andExpect(jsonPath("$.data.newIntervalDays").value(1));

        mockMvc.perform(post("/review/complete")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "totalReviewed", 1,
                                "againCount", 0,
                                "hardCount", 0,
                                "goodCount", 1,
                                "easyCount", 0,
                                "durationSeconds", 10
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.newStreak").value(1));

        // 5b. Quiz flow & selectedOptionId verification
        MvcResult quizRes = mockMvc.perform(post("/quiz/sessions")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "collectionId", collectionId,
                                "source", "COLLECTION",
                                "questionCount", 5
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questions[0].options.length()").value(4))
                .andReturn();

        JsonNode quizData = objectMapper.readTree(quizRes.getResponse().getContentAsString()).path("data");
        String sessionId = quizData.path("id").asText();
        JsonNode q0 = quizData.path("questions").get(0);
        String questionId = q0.path("id").asText();
        String chosenOptionId = q0.path("options").get(0).path("id").asText();

        mockMvc.perform(post("/quiz/sessions/answer")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "questionId", questionId,
                                "selectedOptionId", chosenOptionId,
                                "elapsedMs", 1200
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.answeredCount").value(1));

        mockMvc.perform(post("/quiz/sessions/complete")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "totalAnswered", 1,
                                "correctCount", 1,
                                "durationSeconds", 15
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/quiz/sessions/" + sessionId + "/result")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questions[0].correctOptionId").isNotEmpty())
                .andExpect(jsonPath("$.data.questions[0].selectedOptionId").value(chosenOptionId));

        // Refresh token + Delete vocabulary & collection cleanly
        mockMvc.perform(post("/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", refreshToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());

        mockMvc.perform(delete("/vocabularies/" + vocabId)
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/collections/" + collectionId)
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk());
    }
}
