package com.csit321g4.gith4ppens.insaight.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

import com.csit321g4.gith4ppens.insaight.dto.SubmitAttemptRequest.SubmittedAnswer;

// Checks and scores answers. No database code, so it is easy to test.
public final class AttemptGrader {

    public record Question(int id, String topic, List<String> options, Integer correctAnswer) { }

    public record Graded(Question question, Integer selectedIndex, boolean correct) { }

    private AttemptGrader() { }

    public static List<Graded> grade(List<Question> quiz, List<Integer> questionIds,
                                     List<SubmittedAnswer> answers) {
        Map<Integer, Question> asked = new java.util.LinkedHashMap<>();
        for (Question q : quiz) asked.put(q.id(), q);

        if (questionIds != null && !questionIds.isEmpty()) {
            if (!questionIds.stream().allMatch(id -> id != null && asked.containsKey(id))) {
                throw new IllegalArgumentException("A question does not belong to this quiz.");
            }
            asked.keySet().retainAll(new HashSet<>(questionIds));
        }
        if (asked.isEmpty()) throw new IllegalArgumentException("This quiz has no questions.");

        Map<Integer, Integer> selected = new HashMap<>();
        for (SubmittedAnswer a : answers == null ? List.<SubmittedAnswer>of() : answers) {
            if (a == null || a.questionId() == null || !asked.containsKey(a.questionId())) {
                throw new IllegalArgumentException("An answer does not match a question in this attempt.");
            }
            if (selected.containsKey(a.questionId())) {
                throw new IllegalArgumentException("A question was answered twice.");
            }
            Integer index = a.selectedIndex();
            if (index != null && (index < 0 || index >= asked.get(a.questionId()).options().size())) {
                throw new IllegalArgumentException("A selected option does not exist.");
            }
            selected.put(a.questionId(), index);
        }

        List<Graded> graded = new ArrayList<>();
        for (Question q : asked.values()) {
            Integer index = selected.get(q.id());
            graded.add(new Graded(q, index, index != null && index.equals(q.correctAnswer())));
        }
        return graded;
    }

    public static float percentage(int correct, int total) {
        return total == 0 ? 0 : Math.round(correct * 10000f / total) / 100f;
    }
}
