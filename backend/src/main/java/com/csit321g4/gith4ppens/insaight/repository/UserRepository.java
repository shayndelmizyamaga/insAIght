package com.csit321g4.gith4ppens.insaight.repository;

import com.csit321g4.gith4ppens.insaight.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Integer> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
}
