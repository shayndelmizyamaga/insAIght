package com.csit321g4.gith4ppens.insaight.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;

@Repository 
public interface NoteRepository extends JpaRepository<NoteEntity, Integer>{
        boolean existsByMaterialId(int materialId);
        List<NoteEntity> findByMaterialIdIn(List<Integer> materialIds);
}
