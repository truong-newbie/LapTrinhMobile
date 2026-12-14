package com.vocabverse.user.controller;

import com.vocabverse.common.ApiResponse;
import com.vocabverse.user.dto.UserDtos.ChangePasswordRequest;
import com.vocabverse.user.dto.UserDtos.NotificationSettingsDto;
import com.vocabverse.user.dto.UserDtos.OkResponse;
import com.vocabverse.user.dto.UserDtos.RegisterPushTokenRequest;
import com.vocabverse.user.dto.UserDtos.UpdateProfileRequest;
import com.vocabverse.user.dto.UserDtos.UserResponse;
import com.vocabverse.user.dto.UserDtos.UserStatsResponse;
import com.vocabverse.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ApiResponse<UserResponse> getMe() {
        return ApiResponse.success(userService.getMe());
    }

    @PatchMapping("/me")
    public ApiResponse<UserResponse> updateMe(@Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.success(userService.updateMe(request));
    }

    @PostMapping("/me/password")
    public ApiResponse<OkResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(request);
        return ApiResponse.success(OkResponse.yes());
    }

    @GetMapping({"/me/notifications", "/me/notification-settings"})
    public ApiResponse<NotificationSettingsDto> getNotificationSettings() {
        return ApiResponse.success(userService.getNotificationSettings());
    }

    @PutMapping({"/me/notifications", "/me/notification-settings"})
    public ApiResponse<NotificationSettingsDto> updateNotificationSettings(
            @Valid @RequestBody NotificationSettingsDto request
    ) {
        return ApiResponse.success(userService.updateNotificationSettings(request));
    }

    @PostMapping("/me/push-tokens")
    public ApiResponse<OkResponse> registerPushToken(@Valid @RequestBody RegisterPushTokenRequest request) {
        userService.registerPushToken(request);
        return ApiResponse.success(OkResponse.yes());
    }

    @DeleteMapping("/me/push-tokens/{token}")
    public ApiResponse<OkResponse> unregisterPushToken(@PathVariable String token) {
        userService.unregisterPushToken(token);
        return ApiResponse.success(OkResponse.yes());
    }

    @GetMapping("/me/stats")
    public ApiResponse<UserStatsResponse> getStats() {
        return ApiResponse.success(userService.getStats());
    }
}
