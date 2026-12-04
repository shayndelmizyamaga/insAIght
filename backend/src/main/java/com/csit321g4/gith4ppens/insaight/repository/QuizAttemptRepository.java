package com.csit321g4.gith4ppens.insaight.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321g4.gith4ppens.insaight.entity.QuizAttemptEntity;

public interface QuizAttemptRepository extends JpaRepository<QuizAttemptEntity, Integer> {
    List<QuizAttemptEntity> findByUserIdOrderByAttemptedAtDesc(Integer userId);
    java.util.Optional<QuizAttemptEntity> findByAttemptIdAndUserId(Integer attemptId, Integer userId);
    boolean existsByQuizId(Integer quizId);
}
