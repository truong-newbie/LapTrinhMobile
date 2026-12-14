package com.vocabverse.quiz.controller;

import com.vocabverse.common.ApiResponse;
import com.vocabverse.quiz.dto.QuizDtos.CreateQuizSessionRequest;
import com.vocabverse.quiz.dto.QuizDtos.QuizAnswerRequest;
import com.vocabverse.quiz.dto.QuizDtos.QuizAnswerResponse;
import com.vocabverse.quiz.dto.QuizDtos.QuizCompleteRequest;
import com.vocabverse.quiz.dto.QuizDtos.QuizCompleteResponse;
import com.vocabverse.quiz.dto.QuizDtos.QuizQuestionDto;
import com.vocabverse.quiz.dto.QuizDtos.QuizResultResponse;
import com.vocabverse.quiz.dto.QuizDtos.QuizSessionDto;
import com.vocabverse.quiz.service.QuizService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/quiz")
@RequiredArgsConstructor
public class QuizController {

    private final QuizService quizService;

    @PostMapping("/sessions")
    public ApiResponse<QuizSessionDto> createSession(@Valid @RequestBody CreateQuizSessionRequest request) {
        return ApiResponse.success(quizService.createSession(request));
    }

    @GetMapping("/sessions/{sessionId}/questions")
    public ApiResponse<List<QuizQuestionDto>> getQuestions(@PathVariable String sessionId) {
        return ApiResponse.success(quizService.getSessionQuestions(sessionId));
    }

    @PostMapping("/sessions/answer")
    public ApiResponse<QuizAnswerResponse> submitAnswer(@Valid @RequestBody QuizAnswerRequest request) {
        return ApiResponse.success(quizService.submitAnswer(request));
    }

    @PostMapping("/sessions/complete")
    public ApiResponse<QuizCompleteResponse> completeSession(@Valid @RequestBody QuizCompleteRequest request) {
        return ApiResponse.success(quizService.completeSession(request));
    }

    @GetMapping("/sessions/{sessionId}/result")
    public ApiResponse<QuizResultResponse> getResult(@PathVariable String sessionId) {
        return ApiResponse.success(quizService.getResult(sessionId));
    }
}
