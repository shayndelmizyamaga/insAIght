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
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import org.springframework.security.access.AccessDeniedException;

@Service
public class AttemptService {

    private final QuizRepository quizzes;
    private final CurrentUserProvider currentUser;
    private final QuizAttemptRepository attempts;
    private final AnswerRepository answers;
    private final ResultRepository results;
    private final ObjectMapper mapper = new ObjectMapper()
        .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    public AttemptService(QuizRepository quizzes, CurrentUserProvider currentUser, QuizAttemptRepository attempts,
                          AnswerRepository answers, ResultRepository results) {
        this.quizzes = quizzes;
        this.currentUser = currentUser;
        this.attempts = attempts;
        this.answers = answers;
        this.results = results;
    }

    @Transactional
    public AttemptResultResponse submit(SubmitAttemptRequest request) {
        int userId = currentUser.getCurrentUserId();
        if (request == null || request.quizId() == null) {
            throw new IllegalArgumentException("quizId is required.");
        }
        QuizEntity quiz = quizzes.findOwnedForUpdate(request.quizId(), userId)
            .orElseThrow(() -> new AccessDeniedException("Quiz is unavailable to this user."));

        if (request.parentAttemptId() != null) {
            QuizAttemptEntity parent = attempts.findByAttemptIdAndUserId(request.parentAttemptId(), userId)
                .orElseThrow(() -> new AccessDeniedException("Parent attempt is unavailable to this user."));
            if (!java.util.Objects.equals(parent.getQuizId(), quiz.getQuizId())) {
                throw new IllegalArgumentException("Parent attempt must belong to the submitted quiz.");
            }
        }

        // The score is calculated here from the saved quiz, never taken from the browser
        List<AttemptGrader.Graded> graded = AttemptGrader.grade(
            readQuestions(quiz), request.questionIds(), request.answers());

        QuizAttemptEntity attempt = attempts.save(new QuizAttemptEntity(
            userId, request.quizId(), request.parentAttemptId()));

        for (AttemptGrader.Graded g : graded) {
            answers.save(new AnswerEntity(attempt.getAttemptId(), g.question().id(), g.selectedIndex(),
                g.question().correctAnswer(), g.question().topic(), g.correct()));
        }

        int correct = (int) graded.stream().filter(AttemptGrader.Graded::correct).count();
        results.save(new ResultEntity(attempt.getAttemptId(), correct, graded.size(),
            AttemptGrader.percentage(correct, graded.size())));

        return getResult(attempt.getAttemptId());
    }

    @Transactional(readOnly = true)
    public AttemptResultResponse getResult(int attemptId) {
        return toResponse(attempts.findByAttemptIdAndUserId(attemptId, currentUser.getCurrentUserId())
            .orElseThrow(() -> new AccessDeniedException("Attempt is unavailable to this user.")));
    }

    @Transactional(readOnly = true)
    public List<AttemptResultResponse> getResultsByUser(int userId) {
        int authenticatedUserId = currentUser.getCurrentUserId();
        if (userId != authenticatedUserId) throw new AccessDeniedException("User ID does not match authenticated user.");
        return attempts.findByUserIdOrderByAttemptedAtDesc(authenticatedUserId).stream().map(this::toResponse).toList();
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
