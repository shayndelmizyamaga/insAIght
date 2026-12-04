package com.csit321g4.gith4ppens.insaight.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;

import com.csit321g4.gith4ppens.insaight.dto.SubmitAttemptRequest;
import com.csit321g4.gith4ppens.insaight.entity.*;
import com.csit321g4.gith4ppens.insaight.repository.*;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

class AttemptAuthorizationTest {
    private QuizRepository quizzes;
    private QuizAttemptRepository attempts;
    private AnswerRepository answers;
    private ResultRepository results;
    private AttemptService service;

    @BeforeEach void setup() {
        quizzes = mock(QuizRepository.class);
        attempts = mock(QuizAttemptRepository.class);
        answers = mock(AnswerRepository.class);
        results = mock(ResultRepository.class);
        CurrentUserProvider current = mock(CurrentUserProvider.class);
        when(current.getCurrentUserId()).thenReturn(7);
        service = new AttemptService(quizzes, current, attempts, answers, results);
    }

    private QuizEntity quiz(Integer owner) {
        return new QuizEntity(owner, null, "q", "s", 1,
            "[{\"id\":10,\"topic\":\"T\",\"question\":\"Q\",\"options\":[\"A\",\"B\"],\"correctAnswer\":1}]") {
            @Override public int getQuizId() { return 3; }
        };
    }
    private SubmitAttemptRequest request(Integer quizId, Integer parentId) {
        return new SubmitAttemptRequest(quizId, parentId, null,
            List.of(new SubmitAttemptRequest.SubmittedAnswer(10, 1)));
    }

    @Test void submitsOwnedQuizWithServerCalculatedScore() {
        when(quizzes.findOwnedForUpdate(3, 7)).thenReturn(Optional.of(quiz(7)));
        QuizAttemptEntity saved = mock(QuizAttemptEntity.class);
        when(saved.getAttemptId()).thenReturn(99);
        when(saved.getUserId()).thenReturn(7);
        when(saved.getQuizId()).thenReturn(3);
        when(saved.getAttemptType()).thenReturn("ORIGINAL");
        when(attempts.save(any())).thenReturn(saved);
        when(attempts.findByAttemptIdAndUserId(99, 7)).thenReturn(Optional.of(saved));
        ResultEntity result = mock(ResultEntity.class);
        when(results.save(any())).thenReturn(result);
        when(results.findByAttemptId(99)).thenReturn(Optional.of(result));
        when(answers.findByAttemptIdOrderByAnswerId(99)).thenReturn(List.of());
        assertNotNull(service.submit(request(3, null)));
        verify(attempts).save(any());
        verify(answers).save(argThat(a -> a.isCorrect() && a.getSubmittedAnswer() == 1));
        verify(results).save(argThat(r -> r.getTotalCorrect() == 1 && r.getScore() == 100f));
    }

    @Test void acceptsValidParentAndReturnsOwnedHistoricalResult() {
        when(quizzes.findOwnedForUpdate(3, 7)).thenReturn(Optional.of(quiz(7)));
        QuizAttemptEntity parent = new QuizAttemptEntity(7, 3, null);
        when(attempts.findByAttemptIdAndUserId(55, 7)).thenReturn(Optional.of(parent));
        QuizAttemptEntity saved = mock(QuizAttemptEntity.class);
        when(saved.getAttemptId()).thenReturn(99);
        when(saved.getUserId()).thenReturn(7);
        when(saved.getQuizId()).thenReturn(3);
        when(saved.getParentAttemptId()).thenReturn(55);
        when(saved.getAttemptType()).thenReturn("RETAKE");
        when(attempts.save(any())).thenReturn(saved);
        when(attempts.findByAttemptIdAndUserId(99, 7)).thenReturn(Optional.of(saved));
        ResultEntity result = mock(ResultEntity.class);
        when(results.save(any())).thenReturn(result);
        when(results.findByAttemptId(99)).thenReturn(Optional.of(result));
        when(answers.findByAttemptIdOrderByAnswerId(99)).thenReturn(List.of());

        assertEquals(55, service.submit(request(3, 55)).parentAttemptId());
        assertNotNull(service.getResult(99));
        when(attempts.findByUserIdOrderByAttemptedAtDesc(7)).thenReturn(List.of(saved));
        assertEquals(1, service.getResultsByUser(7).size());
        verify(attempts, atLeastOnce()).findByAttemptIdAndUserId(99, 7);
        verify(attempts).findByUserIdOrderByAttemptedAtDesc(7);
    }

    @Test void rejectsForeignMissingAndLegacyOwnerQuizBeforeAnyPersistence() {
        when(quizzes.findOwnedForUpdate(3, 7)).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> service.submit(request(3, null)));
        verifyNoInteractions(attempts, answers, results);
    }

    @Test void rejectsParentReferencesBeforePersistence() {
        when(quizzes.findOwnedForUpdate(3, 7)).thenReturn(Optional.of(quiz(7)));
        when(attempts.findByAttemptIdAndUserId(55, 7)).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> service.submit(request(3, 55)));
        verify(attempts, never()).save(any());
        verifyNoInteractions(answers, results);
    }

    @Test void rejectsParentFromDifferentQuiz() {
        when(quizzes.findOwnedForUpdate(3, 7)).thenReturn(Optional.of(quiz(7)));
        when(attempts.findByAttemptIdAndUserId(55, 7)).thenReturn(Optional.of(new QuizAttemptEntity(7, 9, null)));
        assertThrows(IllegalArgumentException.class, () -> service.submit(request(3, 55)));
        verify(attempts, never()).save(any());
        verifyNoInteractions(answers, results);
    }

    @Test void resultsAndHistoryAreOwnerScoped() {
        when(attempts.findByAttemptIdAndUserId(1, 7)).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> service.getResult(1));
        assertThrows(AccessDeniedException.class, () -> service.getResultsByUser(8));
        verify(attempts, never()).findByUserIdOrderByAttemptedAtDesc(anyInt());
    }
}
