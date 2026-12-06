
package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.Test;

import com.csit321g4.gith4ppens.insaight.dto.SubmitAttemptRequest.SubmittedAnswer;
import com.csit321g4.gith4ppens.insaight.service.AttemptGrader.Graded;
import com.csit321g4.gith4ppens.insaight.service.AttemptGrader.Question;

class AttemptGraderTest {

    private final Question mcq = new Question(
        1,
        "Database",
        List.of("MySQL", "HTML", "CSS", "JavaScript"),
        0
    );

    private final Question trueFalse = new Question(
        2,
        "Networking",
        List.of("True", "False"),
        1
    );

    @Test
    void shouldGradeMultipleChoiceCorrectly() {
        List<Graded> results = AttemptGrader.grade(
            List.of(mcq),
            List.of(1),
            List.of(new SubmittedAnswer(1, 0))
        );

        assertTrue(results.get(0).correct());
    }

    @Test
    void shouldGradeIncorrectMultipleChoice() {
        List<Graded> results = AttemptGrader.grade(
            List.of(mcq),
            List.of(1),
            List.of(new SubmittedAnswer(1, 2))
        );

        assertFalse(results.get(0).correct());
    }

    @Test
    void shouldGradeTrueFalseCorrectly() {
        List<Graded> results = AttemptGrader.grade(
            List.of(trueFalse),
            List.of(2),
            List.of(new SubmittedAnswer(2, 1))
        );

        assertTrue(results.get(0).correct());
    }

    @Test
    void shouldGradeIncorrectTrueFalse() {
        List<Graded> results = AttemptGrader.grade(
            List.of(trueFalse),
            List.of(2),
            List.of(new SubmittedAnswer(2, 0))
        );

        assertFalse(results.get(0).correct());
    }

    @Test
    void shouldGradeMixedQuizCorrectly() {
        List<Graded> results = AttemptGrader.grade(
            List.of(mcq, trueFalse),
            List.of(1, 2),
            List.of(
                new SubmittedAnswer(1, 0),
                new SubmittedAnswer(2, 0)
            )
        );

        assertEquals(2, results.size());
        assertTrue(results.get(0).correct());
        assertFalse(results.get(1).correct());

        int correct = (int) results.stream()
            .filter(Graded::correct)
            .count();

        assertEquals(
            50.0f,
            AttemptGrader.percentage(correct, results.size()),
            0.001f
        );
    }

    @Test
    void shouldGradeUnansweredQuestionAsIncorrect() {
        List<Graded> results = AttemptGrader.grade(
            List.of(mcq),
            List.of(1),
            List.of(new SubmittedAnswer(1, null))
        );

        assertFalse(results.get(0).correct());
        assertNull(results.get(0).selectedIndex());
    }

    @Test
    void shouldCalculatePerfectScore() {
        assertEquals(100.0f,
            AttemptGrader.percentage(5, 5), 0.001f);
    }

    @Test
    void shouldCalculateZeroScore() {
        assertEquals(0.0f,
            AttemptGrader.percentage(0, 5), 0.001f);
    }

    @Test
    void shouldRoundPercentageCorrectly() {
        assertEquals(66.67f,
            AttemptGrader.percentage(2, 3), 0.001f);
    }

    @Test
    void shouldHandleZeroQuestionsInPercentage() {
        assertEquals(0.0f,
            AttemptGrader.percentage(0, 0), 0.001f);
    }

    @Test
    void shouldRejectInvalidSelectedIndex() {
        assertThrows(IllegalArgumentException.class, () ->
            AttemptGrader.grade(
                List.of(trueFalse),
                List.of(2),
                List.of(new SubmittedAnswer(2, 3))
            )
        );
    }
}
