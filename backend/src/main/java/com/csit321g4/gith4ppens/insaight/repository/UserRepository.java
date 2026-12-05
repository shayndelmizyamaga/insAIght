package com.csit321g4.gith4ppens.insaight.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321g4.gith4ppens.insaight.entity.UserEntity;

import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Integer> {
    Optional<UserEntity> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByEmailAndUserIdNot(String email, Integer userId);
}
