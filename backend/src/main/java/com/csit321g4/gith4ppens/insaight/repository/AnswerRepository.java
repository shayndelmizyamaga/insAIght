package com.csit321g4.gith4ppens.insaight.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321g4.gith4ppens.insaight.entity.AnswerEntity;

public interface AnswerRepository extends JpaRepository<AnswerEntity, Integer> {
    List<AnswerEntity> findByAttemptIdOrderByAnswerId(Integer attemptId);
}
