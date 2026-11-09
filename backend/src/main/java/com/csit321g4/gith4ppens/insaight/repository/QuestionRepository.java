
package com.csit321g4.gith4ppens.insaight.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;

@Repository
public interface QuestionRepository
        extends JpaRepository<QuestionEntity, Integer> {

}
