package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.springframework.test.util.ReflectionTestUtils;

import com.csit321g4.gith4ppens.insaight.controller.QuizController;
import com.csit321g4.gith4ppens.insaight.dto.QuizCreateRequest;
import com.csit321g4.gith4ppens.insaight.dto.QuizUpdateRequest;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import com.fasterxml.jackson.databind.ObjectMapper;

class QuizAuthorizationTest {
    private QuizRepository quizzes;
    private QuizService service;

    @BeforeEach void setUp() {
        quizzes = mock(QuizRepository.class);
        service = new QuizService();
        ReflectionTestUtils.setField(service, "quizRepo", quizzes);
    }

    private QuizEntity quiz(Integer owner, Integer note, String title) {
        return new QuizEntity(owner, note, title, "source", 1, "[]");
    }

    @Test void readsAreScopedByOwnerIncludingLegacyNullOwners() {
        when(quizzes.findByUserId(7)).thenReturn(List.of(quiz(7, null, "mine")));
        assertEquals(1, service.getAllQuizzes(7).size());
        service.getQuizzesByUserId(7);
        service.getQuizzesByNoteId(7, 11);
        verify(quizzes, times(2)).findByUserId(7);
        verify(quizzes).findByUserIdAndNoteId(7, 11);
        assertThrows(NoSuchElementException.class,
            () -> service.getQuizById(3, 7));
        verify(quizzes).findByQuizidAndUserId(3, 7);
    }

    @Test void creationForcesAuthenticatedOwner() {
        QuizEntity requestEntity = quiz(999, null, "new");
        when(quizzes.save(requestEntity)).thenAnswer(inv -> inv.getArgument(0));
        assertEquals(7, service.postQuiz(requestEntity, 7).getUserId());
        verify(quizzes).save(requestEntity);
    }

    @Test void updateChangesOnlyOwnedQuizAndRejectedUpdateLeavesRecordUntouched() {
        QuizEntity existing = quiz(7, null, "before");
        when(quizzes.findByQuizidAndUserId(4, 7)).thenReturn(Optional.of(existing));
        when(quizzes.save(existing)).thenReturn(existing);
        service.putQuiz(4, quiz(999, null, "after"), 7);
        assertEquals("after", existing.getTitle());
        verify(quizzes).save(existing);

        QuizEntity foreign = quiz(8, null, "private");
        when(quizzes.findByQuizidAndUserId(5, 7)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.putQuiz(5, quiz(7, null, "tampered"), 7));
        assertEquals("private", foreign.getTitle());
        verify(quizzes, never()).save(foreign);
    }

    @Test void deleteIsOwnerScopedAndMissingOrLegacyNullOwnerCannotBeDeleted() {
        when(quizzes.findByQuizidAndUserId(5, 7)).thenReturn(Optional.empty());
        assertEquals("Quiz with ID 5 does not exist.", service.deleteQuiz(5, 7));
        verify(quizzes, never()).delete(any(QuizEntity.class));
        when(quizzes.findByQuizidAndUserId(6, 7)).thenReturn(Optional.empty());
        assertEquals("Quiz with ID 6 does not exist.", service.deleteQuiz(6, 7));
        verify(quizzes, never()).delete(any(QuizEntity.class));
    }

    @Test void controllerRejectsForeignNoteCreationAndNoteReassignmentBeforeMutation() {
        CurrentUserProvider current = mock(CurrentUserProvider.class);
        NoteService notes = mock(NoteService.class);
        when(current.getCurrentUserId()).thenReturn(7);
        QuizController controller = new QuizController(service, current, notes);
        when(notes.getOwnedNote(12, 7)).thenThrow(new NoSuchElementException("Note not found"));
        assertThrows(NoSuchElementException.class,
            () -> controller.postQuiz(new QuizCreateRequest(12, "x", "s", 1, "[]")));
        verify(quizzes, never()).save(any());

        QuizEntity existing = quiz(7, null, "original");
        when(quizzes.findByQuizidAndUserId(4, 7)).thenReturn(Optional.of(existing));
        assertThrows(NoSuchElementException.class, () -> controller.putQuiz(4,
            new QuizUpdateRequest(12, "changed", "s", 1, "[]")));
        assertEquals("original", existing.getTitle());
        verify(quizzes, never()).save(any());
    }

    @Test void requestContractDoesNotAcceptSpoofedOwnerFields() {
        ObjectMapper mapper = new ObjectMapper();
        assertThrows(com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException.class, () ->
            mapper.readValue("{\"userId\":999,\"noteId\":null,\"title\":\"x\",\"sourceNotes\":\"s\",\"questionCount\":1,\"questionsJson\":\"[]\"}", QuizCreateRequest.class));
        assertThrows(com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException.class, () ->
            mapper.readValue("{\"userId\":999,\"noteId\":null,\"title\":\"x\",\"sourceNotes\":\"s\",\"questionCount\":1,\"questionsJson\":\"[]\"}", QuizUpdateRequest.class));
    }
}
