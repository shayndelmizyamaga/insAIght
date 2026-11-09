
package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.service.NoteService;

@RestController
@RequestMapping("/note/api")
@CrossOrigin(origins = "http://localhost:5173")
public class NoteController {

    @Autowired
    NoteService nserv;

    // C - Create
    @PostMapping("/postNewNote")
    public NoteEntity postNote(@RequestBody NoteEntity note) {
        return nserv.postNote(note);
    }

    // R - Read
    @GetMapping("/getAllNotes")
    public List<NoteEntity> getAllNotes() {
        return nserv.getAllNotes();
    }

    // U - Update
    @PutMapping("/putNote")
    public NoteEntity putNote(
            @RequestParam int id,
            @RequestBody NoteEntity newNoteDetails) {
        return nserv.putNote(id, newNoteDetails);
    }

    // D - Delete
    @DeleteMapping("/deleteNote/{id}")
    public String deleteNote(@PathVariable int id) {
        return nserv.deleteNote(id);
    }

    // Specific Exception Handler
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }
}
