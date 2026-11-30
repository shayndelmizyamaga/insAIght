package com.csit321g4.gith4ppens.insaight.service;

import java.util.Arrays;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.csit321g4.gith4ppens.insaight.dto.AttemptResultResponse;
import com.csit321g4.gith4ppens.insaight.dto.SubmitAttemptRequest;
import com.csit321g4.gith4ppens.insaight.entity.AnswerEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizAttemptEntity;
import com.csit321g4.gith4ppens.insaight.entity.QuizEntity;
import com.csit321g4.gith4ppens.insaight.entity.ResultEntity;
import com.csit321g4.gith4ppens.insaight.repository.AnswerRepository;
import com.csit321g4.gith4ppens.insaight.repository.QuizAttemptRepository;
import com.csit321g4.gith4ppens.insaight.repository.QuizRepository;
import com.csit321g4.gith4ppens.insaight.repository.ResultRepository;
import com.csit321g4.gith4ppens.insaight.repository.UserRepository;

@Service
public class AttemptService {

    private final QuizRepository quizzes;
    private final UserRepository users;
    private final QuizAttemptRepository attempts;
    private final AnswerRepository answers;
    private final ResultRepository results;
    private final ObjectMapper mapper = new ObjectMapper()
        .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    public AttemptService(QuizRepository quizzes, UserRepository users, QuizAttemptRepository attempts,
                          AnswerRepository answers, ResultRepository results) {
        this.quizzes = quizzes;
        this.users = users;
        this.attempts = attempts;
        this.answers = answers;
        this.results = results;
    }

    @Transactional
    public AttemptResultResponse submit(SubmitAttemptRequest request) {
        if (request.userId() == null || request.quizId() == null) {
            throw new IllegalArgumentException("userId and quizId are required.");
        }
        if (!users.existsById(request.userId())) {
            throw new NoSuchElementException("User not found.");
        }
        QuizEntity quiz = quizzes.findById(request.quizId())
            .orElseThrow(() -> new NoSuchElementException("Quiz not found."));
        if (quiz.getUserId() != null && !quiz.getUserId().equals(request.userId())) {
            throw new IllegalArgumentException("This quiz belongs to another user.");
        }

        if (request.parentAttemptId() != null) {
            QuizAttemptEntity parent = find(request.parentAttemptId());
            if (!parent.getUserId().equals(request.userId())) {
                throw new IllegalArgumentException("The original attempt belongs to another user.");
            }
        }

        // The score is calculated here from the saved quiz, never taken from the browser
        List<AttemptGrader.Graded> graded = AttemptGrader.grade(
            readQuestions(quiz), request.questionIds(), request.answers());

        QuizAttemptEntity attempt = attempts.save(new QuizAttemptEntity(
            request.userId(), request.quizId(), request.parentAttemptId()));

        for (AttemptGrader.Graded g : graded) {
            answers.save(new AnswerEntity(attempt.getAttemptId(), g.question().id(), g.selectedIndex(),
                g.question().correctAnswer(), g.question().topic(), g.correct()));
        }

        int correct = (int) graded.stream().filter(AttemptGrader.Graded::correct).count();
        results.save(new ResultEntity(attempt.getAttemptId(), correct, graded.size(),
            AttemptGrader.percentage(correct, graded.size())));

        return getResult(attempt.getAttemptId());
    }

    public AttemptResultResponse getResult(int attemptId) {
        return toResponse(find(attemptId));
    }

    public List<AttemptResultResponse> getResultsByUser(int userId) {
        return attempts.findByUserIdOrderByAttemptedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    private QuizAttemptEntity find(int attemptId) {
        return attempts.findById(attemptId)
            .orElseThrow(() -> new NoSuchElementException("Attempt not found."));
    }

    private List<AttemptGrader.Question> readQuestions(QuizEntity quiz) {
        try {
            return Arrays.asList(mapper.readValue(quiz.getQuestionsJson(), AttemptGrader.Question[].class));
        } catch (Exception e) {
            throw new IllegalArgumentException("This quiz's questions could not be read.");
        }
    }

    private AttemptResultResponse toResponse(QuizAttemptEntity attempt) {
        ResultEntity result = results.findByAttemptId(attempt.getAttemptId())
            .orElseThrow(() -> new NoSuchElementException("Result not found."));

        List<AttemptResultResponse.AnswerResult> details = answers
            .findByAttemptIdOrderByAnswerId(attempt.getAttemptId()).stream()
            .map(a -> new AttemptResultResponse.AnswerResult(a.getQuestionId(), a.getTopic(),
                a.getSubmittedAnswer(), a.getCorrectAnswer(), a.isCorrect()))
            .toList();

        return new AttemptResultResponse(attempt.getAttemptId(), attempt.getUserId(), attempt.getQuizId(),
            attempt.getParentAttemptId(), attempt.getAttemptType(), result.getTotalCorrect(),
            result.getTotalQuestions(), result.getScore(), result.getCompletedAt(), details);
    }
}
