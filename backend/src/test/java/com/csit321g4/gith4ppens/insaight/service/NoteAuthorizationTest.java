package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.repository.MaterialRepository;
import com.csit321g4.gith4ppens.insaight.repository.NoteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NoteAuthorizationTest {
    private NoteRepository notes;
    private MaterialRepository materials;
    private NoteService service;

    @BeforeEach void setUp() {
        notes = mock(NoteRepository.class);
        materials = mock(MaterialRepository.class);
        service = new NoteService(notes, materials);
    }

    private MaterialEntity ownedMaterial() { return new MaterialEntity(7, "title", "content"); }

    @Test void createUnderOwnedMaterialSucceedsAndClientIdIsNotUsedForLookup() {
        NoteEntity note = new NoteEntity(4, "summary", "points", false);
        when(materials.findById(4)).thenReturn(Optional.of(ownedMaterial()));
        when(notes.save(note)).thenReturn(note);
        assertSame(note, service.postNote(note, 7));
        verify(notes).save(note);
        verify(notes, never()).findById(anyInt());
    }

    @Test void createUnderOtherUsersMaterialIsRejectedWithoutSave() {
        when(materials.findById(4)).thenReturn(Optional.of(new MaterialEntity(8, "title", "content")));
        assertThrows(java.util.NoSuchElementException.class,
                () -> service.postNote(new NoteEntity(4, "s", "p", false), 7));
        verify(notes, never()).save(any());
    }

    @Test void retrievalUsesOwnedMaterialsAndOmitsMissingParentNotes() {
        MaterialEntity material = ownedMaterial();
        when(materials.findByUserId(7)).thenReturn(List.of(material));
        service.getAllNotes(7);
        verify(materials).findByUserId(7);
        verify(notes).findByMaterialIdIn(List.of(material.getMaterialId()));
        verify(notes, never()).findAll();
    }

    @Test void retrievalWithNoMaterialsReturnsNoNotes() {
        when(materials.findByUserId(7)).thenReturn(List.of());
        assertTrue(service.getAllNotes(7).isEmpty());
        verify(notes, never()).findByMaterialIdIn(anyList());
    }

    @Test void authorizedUpdatePreservesParentAndSaves() {
        NoteEntity existing = new NoteEntity(4, "old", "old", false);
        when(notes.findById(5)).thenReturn(Optional.of(existing));
        when(materials.findById(4)).thenReturn(Optional.of(ownedMaterial()));
        when(notes.save(existing)).thenReturn(existing);
        service.putNote(5, new NoteEntity(99, "new", "new points", true), 7);
        assertEquals(4, existing.getMaterialId());
        assertEquals("new", existing.getSummary());
        verify(notes).save(existing);
    }

    @Test void unauthorizedUpdateDoesNotSave() {
        NoteEntity existing = new NoteEntity(4, "old", "old", false);
        when(notes.findById(5)).thenReturn(Optional.of(existing));
        when(materials.findById(4)).thenReturn(Optional.of(new MaterialEntity(8, "title", "content")));
        assertThrows(java.util.NoSuchElementException.class,
                () -> service.putNote(5, new NoteEntity(4, "new", "new", true), 7));
        verify(notes, never()).save(any());
    }

    @Test void deleteAuthorizedDeletes() {
        NoteEntity existing = new NoteEntity(4, "summary", "points", false);
        when(notes.findById(5)).thenReturn(Optional.of(existing));
        when(materials.findById(4)).thenReturn(Optional.of(ownedMaterial()));
        service.deleteNote(5, 7);
        verify(notes).delete(existing);
    }

    @Test void unauthorizedDeleteDoesNotDelete() {
        NoteEntity existing = new NoteEntity(4, "summary", "points", false);
        when(notes.findById(5)).thenReturn(Optional.of(existing));
        when(materials.findById(4)).thenReturn(Optional.empty());
        assertThrows(java.util.NoSuchElementException.class, () -> service.deleteNote(5, 7));
        verify(notes, never()).delete(any(NoteEntity.class));
    }

    @Test void noteIdFromRequestIsNotUsedToOverwriteAnExistingNote() {
        NoteEntity note = new NoteEntity(4, "summary", "points", false);
        when(materials.findById(4)).thenReturn(Optional.of(ownedMaterial()));
        when(notes.save(note)).thenReturn(note);
        service.postNote(note, 7);
        verify(notes).save(note);
        verify(notes, never()).findById(anyInt());
    }
}
