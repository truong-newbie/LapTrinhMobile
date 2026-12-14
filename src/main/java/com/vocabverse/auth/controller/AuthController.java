package com.vocabverse.auth.controller;

import com.vocabverse.auth.dto.AuthDtos.LoginRequest;
import com.vocabverse.auth.dto.AuthDtos.LoginResponse;
import com.vocabverse.auth.dto.AuthDtos.LogoutRequest;
import com.vocabverse.auth.dto.AuthDtos.RefreshTokenRequest;
import com.vocabverse.auth.dto.AuthDtos.RefreshTokenResponse;
import com.vocabverse.auth.dto.AuthDtos.RegisterRequest;
import com.vocabverse.auth.dto.AuthDtos.RegisterResponse;
import com.vocabverse.auth.service.AuthService;
import com.vocabverse.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ApiResponse<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ApiResponse.success("Register successfully", authService.register(request));
    }

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.success("Login successfully", authService.login(request));
    }

    @PostMapping("/refresh")
    public ApiResponse<RefreshTokenResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ApiResponse.success(authService.refresh(request));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@RequestBody(required = false) LogoutRequest request) {
        authService.logout(request == null ? null : request.refreshToken());
        return ApiResponse.success("Logout successfully", null);
    }
}
