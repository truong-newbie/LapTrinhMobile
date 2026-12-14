package com.vocabverse.user.repository;

import com.vocabverse.user.entity.UserNotificationSettingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserNotificationSettingRepository
        extends JpaRepository<UserNotificationSettingEntity, String> {
}
