package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.repository.MaterialRepository;
import com.csit321g4.gith4ppens.insaight.repository.NoteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class MaterialAuthorizationTest {
    private MaterialRepository materials;
    private NoteRepository notes;
    private MaterialService service;

    @BeforeEach void setUp() {
        materials = mock(MaterialRepository.class);
        notes = mock(NoteRepository.class);
        service = new MaterialService(materials, notes);
    }

    @Test void createUsesAuthenticatedOwnerAndSaves() {
        MaterialEntity input = new MaterialEntity(999, "title", "content");
        when(materials.save(input)).thenReturn(input);
        assertSame(input, service.postMaterial(input, 7));
        assertEquals(7, input.getUserId());
        verify(materials).save(input);
    }

    @Test void createIgnoresClientSuppliedId() {
        MaterialEntity input = new MaterialEntity(1, "title", "content");
        when(materials.save(input)).thenReturn(input);
        service.postMaterial(input, 7);
        verify(materials).save(input);
        verify(materials, never()).findById(anyInt());
    }

    @Test void retrievalUsesOwnerScopedQuery() {
        service.getAllMaterials(7);
        verify(materials).findByUserId(7);
        verify(materials, never()).findAll();
    }

    @Test void authorizedUpdateSavesAndPreservesOwner() {
        MaterialEntity existing = new MaterialEntity(7, "old", "old");
        when(materials.findByMaterialIdAndUserId(4, 7)).thenReturn(Optional.of(existing));
        when(materials.save(existing)).thenReturn(existing);
        MaterialEntity updated = service.putMaterial(4, new MaterialEntity(55, "new", "new"), 7);
        assertEquals("new", updated.getTitle());
        assertEquals(7, updated.getUserId());
        verify(materials).save(existing);
    }

    @Test void unauthorizedUpdateDoesNotSave() {
        when(materials.findByMaterialIdAndUserId(4, 7)).thenReturn(Optional.empty());
        assertThrows(java.util.NoSuchElementException.class,
                () -> service.putMaterial(4, new MaterialEntity(7, "new", "new"), 7));
        verify(materials, never()).save(any());
    }

    @Test void deleteAuthorizedWithoutNotes() {
        MaterialEntity existing = new MaterialEntity(7, "title", "content");
        when(materials.findByMaterialIdAndUserId(4, 7)).thenReturn(Optional.of(existing));
        when(notes.existsByMaterialId(4)).thenReturn(false);
        service.deleteMaterial(4, 7);
        verify(materials).delete(existing);
    }

    @Test void unauthorizedDeleteDoesNotCheckNotesOrDelete() {
        when(materials.findByMaterialIdAndUserId(4, 7)).thenReturn(Optional.empty());
        assertThrows(java.util.NoSuchElementException.class, () -> service.deleteMaterial(4, 7));
        verify(notes, never()).existsByMaterialId(anyInt());
        verify(materials, never()).delete(any(MaterialEntity.class));
    }

    @Test void deleteRestrictionRemainsWhenNotesExist() {
        MaterialEntity existing = new MaterialEntity(7, "title", "content");
        when(materials.findByMaterialIdAndUserId(4, 7)).thenReturn(Optional.of(existing));
        when(notes.existsByMaterialId(4)).thenReturn(true);
        assertTrue(service.deleteMaterial(4, 7).contains("associated Notes"));
        verify(materials, never()).delete(any(MaterialEntity.class));
    }
}
