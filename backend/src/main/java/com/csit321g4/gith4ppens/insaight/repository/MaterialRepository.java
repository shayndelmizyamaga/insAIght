package com.csit321g4.gith4ppens.insaight.repository;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;

@Repository 
public interface MaterialRepository extends JpaRepository<MaterialEntity, Integer>{
}
