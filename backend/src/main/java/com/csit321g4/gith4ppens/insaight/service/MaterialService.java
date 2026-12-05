package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.repository.MaterialRepository;
import com.csit321g4.gith4ppens.insaight.repository.NoteRepository;

@Service
public class MaterialService {
    private final MaterialRepository mrepo;
    private final NoteRepository nrepo;

    public MaterialService(MaterialRepository mrepo, NoteRepository nrepo) {
        this.mrepo = mrepo;
        this.nrepo = nrepo;
    }

    public MaterialEntity postMaterial(MaterialEntity material, int userId) {
        material.setUserId(userId);
        return mrepo.save(material);
    }

    public List<MaterialEntity> getAllMaterials(int userId) {
        return mrepo.findByUserId(userId);
    }

    public MaterialEntity putMaterial(int id, MaterialEntity newDetails, int userId) {
        MaterialEntity material = getOwnedMaterial(id, userId);
        material.setTitle(newDetails.getTitle());
        material.setContent(newDetails.getContent());
        return mrepo.save(material);
    }

    @Transactional
    public String deleteMaterial(int id, int userId) {
        MaterialEntity material = getOwnedMaterial(id, userId);
        if (nrepo.existsByMaterialId(id)) {
            return "Cannot delete Material " + id + " because it has associated Notes.";
        }
        mrepo.delete(material);
        return "Material " + id + " is successfully deleted!";
    }

    public MaterialEntity getOwnedMaterial(int id, int userId) {
        return mrepo.findByMaterialIdAndUserId(id, userId)
                .orElseThrow(() -> new NoSuchElementException("Material " + id + " does not exist!"));
    }
}
