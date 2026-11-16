
package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.repository.NoteRepository;
import com.csit321g4.gith4ppens.insaight.repository.MaterialRepository;

@Service
public class NoteService {

    @Autowired
    NoteRepository nrepo;

    @Autowired
    MaterialRepository mrepo;

    // C - Create
    public NoteEntity postNote(NoteEntity note) {

        if (!mrepo.existsById(note.getMaterialId())) {
            throw new NoSuchElementException(
                "Material " + note.getMaterialId() + " does not exist!");
        }

        return nrepo.save(note);
    }

    // R - Read
    public List<NoteEntity> getAllNotes() {
        return nrepo.findAll();
    }

    // U - Update
    public NoteEntity putNote(int id, NoteEntity newNoteDetails) {

        NoteEntity note = new NoteEntity();

        try {
            // findById is a pre-defined method of the repository
            note = nrepo.findById(id).get();

            note.setSummary(newNoteDetails.getSummary());
            note.setKeyPoints(newNoteDetails.getKeyPoints());
            note.setIsFinalized(newNoteDetails.getIsFinalized());

        } catch (NoSuchElementException ex) {
            throw new NoSuchElementException(
                "Note " + id + " does not exist!");
        }

        return nrepo.save(note);
    }

    // D - Delete
    public String deleteNote(int id) {
        String msg = "";

        if (nrepo.existsById(id)) {
            nrepo.deleteById(id);
            msg = "Note " + id + " is successfully deleted!";
        } else {
            msg = "Note " + id + " does not exist!";
        }

        return msg;
    }
}
