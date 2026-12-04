package com.csit321g4.gith4ppens.insaight.service;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class OwnershipRequestJsonTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test void materialIdFromJsonIsIgnoredOnCreate() throws Exception {
        MaterialEntity material = mapper.readValue(
                "{\"materialId\":123,\"userId\":999,\"title\":\"title\",\"content\":\"body\"}",
                MaterialEntity.class);
        assertEquals(0, material.getMaterialId());
        assertEquals(999, material.getUserId()); // Service replaces this with the authenticated ID.
    }

    @Test void noteIdFromJsonIsIgnoredOnCreate() throws Exception {
        NoteEntity note = mapper.readValue(
                "{\"noteId\":123,\"materialId\":4,\"summary\":\"summary\"}", NoteEntity.class);
        assertEquals(0, note.getNoteId());
        assertEquals(4, note.getMaterialId());
    }
}
