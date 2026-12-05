package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.csit321g4.gith4ppens.insaight.dto.NoteCreateRequest;
import com.csit321g4.gith4ppens.insaight.dto.NoteUpdateRequest;
import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.service.NoteService;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;

@RestController
@RequestMapping("/note/api")
public class NoteController {

    private final NoteService nserv;
    private final CurrentUserProvider currentUser;

    public NoteController(NoteService nserv, CurrentUserProvider currentUser) {
        this.nserv = nserv;
        this.currentUser = currentUser;
    }

    // C - Create
    @PostMapping("/postNewNote")
    public NoteEntity postNote(@RequestBody NoteCreateRequest request) {

        int userId = currentUser.getCurrentUserId();

        NoteEntity note = new NoteEntity(
                request.materialId(),
                request.summary(),
                request.keyPoints(),
                request.isFinalized()
        );

        return nserv.postNote(note, userId);
    }

    // R - Read
    @GetMapping("/getAllNotes")
    public List<NoteEntity> getAllNotes() {
        return nserv.getAllNotes(currentUser.getCurrentUserId());
    }

    // U - Update
    @PutMapping("/putNote")
    public NoteEntity putNote(
            @RequestParam int id,
            @RequestBody NoteUpdateRequest request) {

        int userId = currentUser.getCurrentUserId();

        NoteEntity newNoteDetails = new NoteEntity();
        newNoteDetails.setSummary(request.summary());
        newNoteDetails.setKeyPoints(request.keyPoints());
        newNoteDetails.setIsFinalized(request.isFinalized());

        return nserv.putNote(id, newNoteDetails, userId);
    }

    // D - Delete
    @DeleteMapping("/deleteNote/{id}")
    public String deleteNote(@PathVariable int id) {
        return nserv.deleteNote(id, currentUser.getCurrentUserId());
    }

    // Specific Exception Handler
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }
}