package com.csit321g4.gith4ppens.insaight.repository;

import com.csit321g4.gith4ppens.insaight.entity.PasswordResetTokenEntity;
import com.csit321g4.gith4ppens.insaight.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface PasswordResetTokenRepository
        extends JpaRepository<PasswordResetTokenEntity, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PasswordResetTokenEntity> findByTokenHash(String tokenHash);

    void deleteByUser(UserEntity user);
}