package com.csit321g4.gith4ppens.insaight.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse;
import com.csit321g4.gith4ppens.insaight.dto.WeakTopicResponse;
import com.csit321g4.gith4ppens.insaight.dto.WeakTopicResponse.WeakQuestion;
import com.csit321g4.gith4ppens.insaight.dto.WeakTopicResponse.WeakTopic;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;

@Service
public class WeakTopicService {

    private final AttemptService attempts;
    private final QuizRepository quizzes;

    public WeakTopicService(
        AttemptService attempts,
        QuizRepository quizzes
    ) {
        this.attempts = attempts;
        this.quizzes = quizzes;
    }

    private record TopicKey(Integer noteId, String topic) {}

    private record QuestionKey(int quizId, int questionId) {}

    private static class TopicState {
        final Set<Integer> attemptIds = new HashSet<>();
        final Map<QuestionKey, WeakQuestion> unresolved =
            new LinkedHashMap<>();

        int correct;
        int incorrect;
    }

    @Transactional(readOnly = true)
    public WeakTopicResponse getWeakTopics(int userId) {

        // Existing service enforces authenticated ownership.
        var history = new ArrayList<>(
            attempts.getResultsByUser(userId)
        );

        Map<Integer, QuizEntity> ownedQuizzes =
            quizzes.findByUserId(userId).stream()
                .collect(Collectors.toMap(
                    QuizEntity::getQuizId,
                    q -> q
                ));

        history.sort(
            Comparator.comparing(
                AttemptResultResponse::completedAt
            ).thenComparingInt(
                AttemptResultResponse::attemptId
            )
        );

        Map<TopicKey, TopicState> topics =
            new LinkedHashMap<>();

        for (var attempt : history) {

            var quiz = ownedQuizzes.get(attempt.quizId());

            if (quiz == null || quiz.getNoteId() == null) {
                continue;
            }

            for (var answer : attempt.answers()) {

                if (answer.topic() == null
                    || answer.topic().isBlank()
                    || answer.questionId() == null) {
                    continue;
                }

                var key = new TopicKey(
                    quiz.getNoteId(),
                    answer.topic().trim()
                );

                var state = topics.computeIfAbsent(
                    key,
                    k -> new TopicState()
                );

                var question = new QuestionKey(
                    quiz.getQuizId(),
                    answer.questionId()
                );

                state.attemptIds.add(attempt.attemptId());

                if (answer.correct()) {

                    state.correct++;
                    state.unresolved.remove(question);

                } else {

                    state.incorrect++;

                    state.unresolved.put(
                        question,
                        new WeakQuestion(
                            quiz.getQuizId(),
                            answer.questionId(),
                            attempt.attemptId()
                        )
                    );
                }
            }
        }

        // Existing unresolved weak-topic list.
        List<WeakTopic> weakTopics = topics.entrySet()
            .stream()
            .filter(e -> !e.getValue().unresolved.isEmpty())
            .map(e -> {

                var s = e.getValue();

                double accuracy = Math.round(
                    10000.0 * s.correct
                    / (s.correct + s.incorrect)
                ) / 100.0;

                return new WeakTopic(
                    e.getKey().noteId(),
                    e.getKey().topic(),
                    s.attemptIds.size(),
                    s.correct,
                    s.incorrect,
                    accuracy,
                    List.copyOf(s.unresolved.values())
                );

            }).toList();

        // Count topics that have been identified as weak
        // at least once in the student's attempt history.
        int totalIdentifiedTopics = (int) topics.values()
            .stream()
            .filter(s -> s.incorrect > 0)
            .count();

        // Count previously weak topics that no longer
        // contain unresolved questions.
        int totalResolvedTopics = (int) topics.values()
            .stream()
            .filter(s -> s.incorrect > 0)
            .filter(s -> s.unresolved.isEmpty())
            .count();

        // Calculate the percentage of resolved weak topics.
        double resolutionRate = totalIdentifiedTopics == 0
            ? 0.0
            : Math.round(
                10000.0 * totalResolvedTopics
                / totalIdentifiedTopics
            ) / 100.0;

        return new WeakTopicResponse(
            userId,
            weakTopics.size(),
            weakTopics,
            totalIdentifiedTopics,
            totalResolvedTopics,
            resolutionRate
        );
    }
}