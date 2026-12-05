package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.repository.MaterialRepository;
import com.csit321g4.gith4ppens.insaight.repository.NoteRepository;

@Service
public class NoteService {
    private final NoteRepository nrepo;
    private final MaterialRepository mrepo;

    public NoteService(NoteRepository nrepo, MaterialRepository mrepo) {
        this.nrepo = nrepo;
        this.mrepo = mrepo;
    }

    public NoteEntity postNote(NoteEntity note, int userId) {
        requireOwnedMaterial(note.getMaterialId(), userId);
        return nrepo.save(note);
    }

    public List<NoteEntity> getAllNotes(int userId) {
        List<Integer> materialIds = mrepo.findByUserId(userId).stream()
                .map(MaterialEntity::getMaterialId)
                .toList();
        return materialIds.isEmpty() ? List.of() : nrepo.findByMaterialIdIn(materialIds);
    }

    public NoteEntity putNote(int id, NoteEntity newDetails, int userId) {
        NoteEntity note = getOwnedNote(id, userId);
        // A note remains attached to its original material; clients cannot move it.
        note.setSummary(newDetails.getSummary());
        note.setKeyPoints(newDetails.getKeyPoints());
        note.setIsFinalized(newDetails.getIsFinalized());
        return nrepo.save(note);
    }

    @Transactional
    public String deleteNote(int id, int userId) {
        NoteEntity note = getOwnedNote(id, userId);
        nrepo.delete(note);
        return "Note " + id + " is successfully deleted!";
    }

    public NoteEntity getOwnedNote(int id, int userId) {
        NoteEntity note = nrepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Note " + id + " does not exist!"));
        requireOwnedMaterial(note.getMaterialId(), userId);
        return note;
    }

    private void requireOwnedMaterial(int materialId, int userId) {
        mrepo.findById(materialId)
                .filter(material -> material.getUserId() == userId)
                .orElseThrow(() -> new NoSuchElementException("Material " + materialId + " does not exist!"));
    }
}
