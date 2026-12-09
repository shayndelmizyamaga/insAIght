package com.csit321g4.gith4ppens.insaight.service;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.mockito.Mockito.*;

import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse;
import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse.AnswerResult;
import com.csit321g4.gith4ppens.insaight.dto.WeakTopicResponse;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;

class WeakTopicServiceTest {

    private static final int USER_ID = 1;

    private AttemptService attempts;
    private QuizRepository quizzes;
    private WeakTopicService service;

    @BeforeEach
    void setUp() {
        attempts = mock(AttemptService.class);
        quizzes = mock(QuizRepository.class);

        service = new WeakTopicService(attempts, quizzes);

        when(attempts.getResultsByUser(USER_ID))
            .thenReturn(List.of());

        when(quizzes.findByUserId(USER_ID))
            .thenReturn(List.of());
    }

    private QuizEntity quiz(int quizId, int noteId) {
        QuizEntity quiz = mock(QuizEntity.class);

        when(quiz.getQuizId()).thenReturn(quizId);
        when(quiz.getNoteId()).thenReturn(noteId);

        return quiz;
    }

    private AnswerResult answer(
        int questionId,
        String topic,
        boolean correct
    ) {
        return new AnswerResult(
            questionId,
            topic,
            correct ? 0 : 1,
            0,
            correct
        );
    }

    private AttemptResultResponse attempt(
        int attemptId,
        int quizId,
        Integer parentAttemptId,
        AnswerResult... answers
    ) {
        int correct = (int) List.of(answers)
            .stream()
            .filter(AnswerResult::correct)
            .count();

        float score = answers.length == 0
            ? 0.0f
            : Math.round(
                10000.0f * correct / answers.length
            ) / 100.0f;

        return new AttemptResultResponse(
            attemptId,
            USER_ID,
            quizId,
            parentAttemptId,
            parentAttemptId == null ? "ORIGINAL" : "RETAKE",
            correct,
            answers.length,
            score,
            LocalDateTime.of(2026, 12, 7, 10, 0)
                .plusMinutes(attemptId),
            List.of(answers)
        );
    }

    private void setQuizzes(QuizEntity... data) {
        when(quizzes.findByUserId(USER_ID))
            .thenReturn(List.of(data));
    }

    private void setHistory(AttemptResultResponse... data) {
        when(attempts.getResultsByUser(USER_ID))
            .thenReturn(List.of(data));
    }

    // Test 1: Empty attempt history

    @Test
    void shouldReturnEmptyWeakTopicsForNewUser() {
        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(USER_ID, result.userId());
        assertEquals(0, result.totalWeakTopics());
        assertEquals(0, result.totalIdentifiedTopics());
        assertEquals(0, result.totalResolvedTopics());
        assertEquals(0.0, result.resolutionRate(), 0.001);
        assertTrue(result.weakTopics().isEmpty());
    }

    // Test 2: All correct answers

    @Test
    void shouldNotIdentifyCorrectAnswersAsWeakTopics() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", true),
                answer(102, "SQL Joins", true)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(0, result.totalWeakTopics());
        assertEquals(0, result.totalIdentifiedTopics());
        assertEquals(0, result.totalResolvedTopics());
        assertTrue(result.weakTopics().isEmpty());
    }

    // Test 3: Incorrect answer identification

    @Test
    void shouldIdentifyIncorrectAnswerAsWeakTopic() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(1, result.totalWeakTopics());
        assertEquals(1, result.totalIdentifiedTopics());

        var topic = result.weakTopics().get(0);

        assertEquals("Primary Keys", topic.topic());
        assertEquals(Integer.valueOf(10), topic.noteId());
        assertEquals(1, topic.totalAttempts());
        assertEquals(0, topic.correctAnswers());
        assertEquals(1, topic.incorrectAnswers());
        assertEquals(0.0, topic.accuracy(), 0.001);

        var question = topic.unresolvedQuestions().get(0);

        assertEquals(1, question.quizId());
        assertEquals(101, question.questionId());
        assertEquals(1, question.attemptId());
    }

    // Test 4: Unanswered questions

    @Test
    void shouldIdentifyUnansweredQuestionAsWeakTopic() {
        setQuizzes(quiz(1, 10));

        AnswerResult unanswered = new AnswerResult(
            101,
            "Foreign Keys",
            null,
            0,
            false
        );

        setHistory(
            attempt(1, 1, null, unanswered)
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(1, result.totalWeakTopics());

        var topic = result.weakTopics().get(0);

        assertEquals("Foreign Keys", topic.topic());
        assertEquals(1, topic.incorrectAnswers());
        assertEquals(1, topic.unresolvedQuestions().size());
    }

    // Test 5: Successful retake

    @Test
    void shouldResolveWeakTopicAfterSuccessfulRetake() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", false)
            ),
            attempt(
                2, 1, 1,
                answer(101, "Primary Keys", true)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(0, result.totalWeakTopics());
        assertEquals(1, result.totalIdentifiedTopics());
        assertEquals(1, result.totalResolvedTopics());
        assertEquals(100.0, result.resolutionRate(), 0.001);
        assertTrue(result.weakTopics().isEmpty());
    }

    // Test 6: Unsuccessful retake

    @Test
    void shouldRetainWeakTopicAfterFailedRetake() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "SQL Joins", false)
            ),
            attempt(
                2, 1, 1,
                answer(101, "SQL Joins", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(1, result.totalWeakTopics());
        assertEquals(0, result.totalResolvedTopics());

        var topic = result.weakTopics().get(0);

        assertEquals(2, topic.totalAttempts());
        assertEquals(2, topic.incorrectAnswers());
        assertEquals(1, topic.unresolvedQuestions().size());

        assertEquals(
            2,
            topic.unresolvedQuestions().get(0).attemptId()
        );
    }

    // Test 7: Partial improvement

    @Test
    void shouldRetainOnlyRemainingWeakQuestions() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "SQL Joins", false),
                answer(102, "SQL Joins", false)
            ),
            attempt(
                2, 1, 1,
                answer(101, "SQL Joins", true),
                answer(102, "SQL Joins", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(1, result.totalWeakTopics());
        assertEquals(0, result.totalResolvedTopics());

        var topic = result.weakTopics().get(0);

        assertEquals(1, topic.unresolvedQuestions().size());

        assertEquals(
            102,
            topic.unresolvedQuestions().get(0).questionId()
        );

        assertEquals(25.0, topic.accuracy(), 0.001);
    }

    // Test 8: Unrelated quiz submission

    @Test
    void shouldPreserveWeaknessesAcrossDifferentQuizzes() {
        setQuizzes(
            quiz(1, 10),
            quiz(2, 10)
        );

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", false)
            ),
            attempt(
                2, 2, null,
                answer(101, "Primary Keys", true)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(1, result.totalWeakTopics());
        assertEquals(0, result.totalResolvedTopics());

        var topic = result.weakTopics().get(0);

        assertEquals(50.0, topic.accuracy(), 0.001);
        assertEquals(1, topic.unresolvedQuestions().size());

        assertEquals(
            1,
            topic.unresolvedQuestions().get(0).quizId()
        );
    }

    // Test 9: Separate source lessons

    @Test
    void shouldTrackSameTopicSeparatelyAcrossLessons() {
        setQuizzes(
            quiz(1, 10),
            quiz(2, 20)
        );

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Database", false)
            ),
            attempt(
                2, 2, null,
                answer(102, "Database", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(2, result.totalWeakTopics());
        assertEquals(2, result.totalIdentifiedTopics());

        assertTrue(
            result.weakTopics().stream()
                .anyMatch(topic -> topic.noteId() == 10)
        );

        assertTrue(
            result.weakTopics().stream()
                .anyMatch(topic -> topic.noteId() == 20)
        );
    }

    // Test 10: Historical accuracy

    @Test
    void shouldCalculateHistoricalAccuracyCorrectly() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Normalization", true),
                answer(102, "Normalization", true),
                answer(103, "Normalization", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        var topic = result.weakTopics().get(0);

        assertEquals(2, topic.correctAnswers());
        assertEquals(1, topic.incorrectAnswers());
        assertEquals(66.67, topic.accuracy(), 0.001);
    }

    // Test 11: Improvement metrics

    @Test
    void shouldCalculateResolutionRateCorrectly() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", false),
                answer(102, "Foreign Keys", false),
                answer(103, "SQL Joins", false)
            ),
            attempt(
                2, 1, 1,
                answer(101, "Primary Keys", true),
                answer(102, "Foreign Keys", true),
                answer(103, "SQL Joins", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(3, result.totalIdentifiedTopics());
        assertEquals(2, result.totalResolvedTopics());
        assertEquals(1, result.totalWeakTopics());
        assertEquals(66.67, result.resolutionRate(), 0.001);

        assertEquals(
            "SQL Joins",
            result.weakTopics().get(0).topic()
        );
    }

    // Test 12: Previously resolved weakness reappears

    @Test
    void shouldReintroducePreviouslyResolvedWeakTopic() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", false)
            ),
            attempt(
                2, 1, 1,
                answer(101, "Primary Keys", true)
            ),
            attempt(
                3, 1, 2,
                answer(101, "Primary Keys", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(1, result.totalIdentifiedTopics());
        assertEquals(0, result.totalResolvedTopics());
        assertEquals(1, result.totalWeakTopics());
        assertEquals(0.0, result.resolutionRate(), 0.001);

        var topic = result.weakTopics().get(0);

        assertEquals(33.33, topic.accuracy(), 0.001);

        assertEquals(
            3,
            topic.unresolvedQuestions().get(0).attemptId()
        );
    }

    // Test 13: Distinct attempt counting

    @Test
    void shouldCountDistinctAttemptsInsteadOfQuestions() {
        setQuizzes(quiz(1, 10));

        setHistory(
            attempt(
                1, 1, null,
                answer(101, "SQL Joins", false),
                answer(102, "SQL Joins", false),
                answer(103, "SQL Joins", false)
            ),
            attempt(
                2, 1, 1,
                answer(101, "SQL Joins", true),
                answer(102, "SQL Joins", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        var topic = result.weakTopics().get(0);

        assertEquals(2, topic.totalAttempts());
        assertEquals(1, topic.correctAnswers());
        assertEquals(4, topic.incorrectAnswers());
        assertEquals(20.0, topic.accuracy(), 0.001);
        assertEquals(2, topic.unresolvedQuestions().size());
    }

    // Test 14: Chronological processing

    @Test
    void shouldProcessAttemptsInChronologicalOrder() {
        setQuizzes(quiz(1, 10));

        // History deliberately supplied newest first.

        setHistory(
            attempt(
                2, 1, 1,
                answer(101, "Primary Keys", true)
            ),
            attempt(
                1, 1, null,
                answer(101, "Primary Keys", false)
            )
        );

        WeakTopicResponse result =
            service.getWeakTopics(USER_ID);

        assertEquals(0, result.totalWeakTopics());
        assertEquals(1, result.totalIdentifiedTopics());
        assertEquals(1, result.totalResolvedTopics());
        assertEquals(100.0, result.resolutionRate(), 0.001);
    }
}