package com.csit321g4.gith4ppens.insaight.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;

@Repository 
public interface QuizRepository extends JpaRepository<QuizEntity, Integer> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select q from QuizEntity q where q.quizid = :quizid and q.userId = :userId")
    java.util.Optional<QuizEntity> findOwnedForUpdate(@org.springframework.data.repository.query.Param("quizid") Integer quizid,
                                                       @org.springframework.data.repository.query.Param("userId") Integer userId);
    List<QuizEntity> findByUserId(Integer userId);
    List<QuizEntity> findByUserIdAndNoteId(Integer userId, Integer noteId);
    java.util.Optional<QuizEntity> findByQuizidAndUserId(Integer quizid, Integer userId);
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
