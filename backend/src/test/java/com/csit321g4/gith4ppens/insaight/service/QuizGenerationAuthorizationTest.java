package com.csit321g4.gith4ppens.insaight.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.NoSuchElementException;

import com.csit321g4.gith4ppens.insaight.controller.QuizController;
import com.csit321g4.gith4ppens.insaight.entity.NoteEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import com.csit321g4.gith4ppens.insaight.service.AiQuizGeneratorService.GeneratedQuestion;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class QuizGenerationAuthorizationTest {
    private QuizRepository quizRepository;
    private QuestionService questionService;
    private AiQuizGeneratorService aiService;
    private QuizService quizService;

    @BeforeEach
    void setup() {
        quizRepository = mock(QuizRepository.class);
        questionService = mock(QuestionService.class);
        aiService = mock(AiQuizGeneratorService.class);
        quizService = new QuizService();
        ReflectionTestUtils.setField(quizService, "quizRepo", quizRepository);
        ReflectionTestUtils.setField(quizService, "questionService", questionService);
        ReflectionTestUtils.setField(quizService, "aiQuizGeneratorService", aiService);
    }

    @Test
    void requestContractRejectsSpoofedUserAndQuizOwnershipFields() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        assertThrows(com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException.class, () -> mapper.readValue(
            "{\"userId\":999,\"id\":888,\"noteId\":7,\"notes\":\"lesson\",\"numQuestions\":1}",
            QuizController.GenerateQuizRequest.class));
        var request = mapper.readValue(
            "{\"noteId\":7,\"notes\":\"lesson\",\"numQuestions\":1}", QuizController.GenerateQuizRequest.class);
        assertEquals(7, request.noteId());
        assertEquals("lesson", request.notes());
        assertFalse(java.util.Arrays.stream(request.getClass().getRecordComponents())
            .anyMatch(component -> component.getName().equals("userId") || component.getName().equals("id")));
    }

    @Test
    void generatedQuizUsesExplicitAuthenticatedOwnerWithAiAndNoNote() throws Exception {
        when(aiService.generateQuestionsFromNotes(anyString(), anyInt(), anyString(), any())).thenReturn(
            List.of(new GeneratedQuestion("topic", "question", List.of("a", "b"), 0)));
        when(questionService.postQuestion(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(quizRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        QuizEntity saved = quizService.generateAndSaveQuiz(42, null, "title", "unsaved notes", 1, ignored -> {});

        assertEquals(42, saved.getUserId());
        assertNull(saved.getNoteId());
        verify(aiService).generateQuestionsFromNotes(eq("unsaved notes"), eq(1), eq("multiple-choice"), any());
    }

    @Test
    void backendTemplateFallbackUsesSameAuthenticatedOwner() throws Exception {
        when(aiService.generateQuestionsFromNotes(anyString(), anyInt(), anyString(), any()))
            .thenThrow(new IllegalStateException("AI unavailable"));
        when(questionService.postQuestion(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(quizRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        QuizEntity saved = quizService.generateAndSaveQuiz(42, null, "title", "notes for fallback", 1, ignored -> {});

        assertEquals(42, saved.getUserId());
        assertNull(saved.getNoteId());
        assertEquals(1, saved.getQuestionCount());
        verify(questionService).postQuestion(any(QuestionEntity.class));
    }

    @Test
    void quizCannotBeGeneratedWithoutAValidAuthenticatedOwner() {
        assertThrows(IllegalArgumentException.class,
            () -> quizService.generateAndSaveQuiz(null, null, "title", "notes", 1, ignored -> {}));
        verifyNoInteractions(aiService, questionService, quizRepository);
    }

    @Test
    void foreignAndMissingNotesAreRejectedBeforeAsyncServiceStarts() throws Exception {
        QuizService generation = mock(QuizService.class);
        CurrentUserProvider current = mock(CurrentUserProvider.class);
        NoteService notes = mock(NoteService.class);
        when(current.getCurrentUserId()).thenReturn(10);
        when(notes.getOwnedNote(5, 10)).thenThrow(new NoSuchElementException("Note 5 does not exist!"));
        QuizController controller = new QuizController(generation, current, notes);
        assertThrows(NoSuchElementException.class, () -> controller.generateQuizStream(
            new QuizController.GenerateQuizRequest(5, "title", "spoof", 1, null)));
        verifyNoInteractions(generation);
    }

    @Test
    void ownedNoteIsAuthorizedAndPassedIntoAsyncGeneration() throws Exception {
        QuizService generation = mock(QuizService.class);
        CurrentUserProvider current = mock(CurrentUserProvider.class);
        NoteService notes = mock(NoteService.class);
        when(current.getCurrentUserId()).thenReturn(10);
        when(notes.getOwnedNote(5, 10)).thenReturn(new NoteEntity(2, "summary", "point one\npoint two", true));
        when(generation.generateAndSaveQuiz(
                eq(10), eq(5), anyString(), eq("summary\npoint one\npoint two"), eq(1), eq("multiple-choice"), any()))
            .thenReturn(new QuizEntity(10, 5, "title", "source", 0, "[]"));

        assertNotNull(new QuizController(generation, current, notes).generateQuizStream(
            new QuizController.GenerateQuizRequest(5, "title", "untrusted text", 1, null)));
        verify(generation, timeout(1000)).generateAndSaveQuiz(
            eq(10), eq(5), eq("title"), eq("summary\npoint one\npoint two"), eq(1), eq("multiple-choice"), any());
    }
}
