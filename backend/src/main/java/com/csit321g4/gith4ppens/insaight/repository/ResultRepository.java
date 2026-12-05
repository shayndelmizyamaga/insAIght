package com.csit321g4.gith4ppens.insaight.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321g4.gith4ppens.insaight.entity.ResultEntity;

public interface ResultRepository extends JpaRepository<ResultEntity, Integer> {
    Optional<ResultEntity> findByAttemptId(Integer attemptId);
}
