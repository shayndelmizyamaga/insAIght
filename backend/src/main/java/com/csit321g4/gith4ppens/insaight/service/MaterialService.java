
package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.csit321g4.gith4ppens.insaight.repository.MaterialRepository;
import com.csit321g4.gith4ppens.insaight.repository.NoteRepository;
import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;

@Service
public class MaterialService {

    @Autowired
    MaterialRepository mrepo;

    @Autowired
    NoteRepository nrepo;

    public MaterialService() {
        // Auto-generated constructor stub
    }

    // C - CREATE
    public MaterialEntity postMaterial(MaterialEntity Material) {
        return mrepo.save(Material);
    }

    // R - READ
    public List<MaterialEntity> getAllMaterials() {
        return mrepo.findAll();
    }

    // U - UPDATE
    public MaterialEntity putMaterial(int id, MaterialEntity newMaterialDetails) {

        MaterialEntity material = new MaterialEntity();

        try {
            material = mrepo.findById(id).get();

            material.setTitle(newMaterialDetails.getTitle());
            material.setContent(newMaterialDetails.getContent());

        } catch (NoSuchElementException ex) {
            throw new NoSuchElementException(
                "Material " + id + " does not exist!");
        }

        return mrepo.save(material);
    }

    // D - DELETE
    public String deleteMaterial(int id) {

        if (!mrepo.existsById(id)) {
            return "Material " + id + " does not exist!";
        }

        if (nrepo.existsByMaterialId(id)) {
            return "Cannot delete Material " + id +
                " because it has associated Notes.";
        }

        mrepo.deleteById(id);

        return "Material " + id + " is successfully deleted!";
    }
}
