package com.csit321g4.gith4ppens.insaight.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;

@Repository 
public interface QuizRepository extends JpaRepository<QuizEntity, Integer> {
    List<QuizEntity> findByUserId(Integer userId);
    List<QuizEntity> findByNoteId(Integer noteId);
}

// package com.csit321g4.gith4ppens.insaight.repository;

// import org.springframework.data.jpa.repository.JpaRepository;
// import org.springframework.stereotype.Repository;

// import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;


// // extends JpaRepository to provide CRUD operations for 
// // QuizEntity objects in the database
// @Repository
// public interface QuizRepository extends JpaRepository<QuizEntity, Integer> {
// }
