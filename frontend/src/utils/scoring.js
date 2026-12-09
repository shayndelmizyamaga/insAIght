/**
 * Calculates quiz scores from submitted answers.
 * Used for temporary quizzes and local previews.
 */
export function gradeQuiz(questions = [], answers = {}) {
  const results = questions.map((question) => {
    const selectedAnswer = answers[question.id] ?? null;

    const isCorrect =
      selectedAnswer !== null &&
      selectedAnswer === question.correctAnswer;

    return {
      ...question,
      selectedAnswer,
      isCorrect,
    };
  });

  const total = results.length;

  const correctCount = results.filter(
    (result) => result.isCorrect
  ).length;

  const incorrectCount = total - correctCount;

  const percentage =
    total > 0
      ? Math.round((correctCount / total) * 100)
      : 0;

  return {
    results,
    total,
    correctCount,
    incorrectCount,
    percentage,
  };
}

//Converts persisted backend results into the
//format required by the existing Results page.
 
export function formatAttemptResult(
  questions = [],
  attemptResult
) {
  const questionsById = new Map(
    questions.map((question) => [question.id, question])
  );

  const results = attemptResult.answers.map((answer) => {
    const question = questionsById.get(answer.questionId);

    return {
      ...question,
      id: answer.questionId,
      topic: answer.topic ?? question?.topic,
      question: question?.question ?? "Question unavailable",
      options: question?.options ?? [],
      selectedAnswer: answer.submittedAnswer,
      correctAnswer: answer.correctAnswer,
      isCorrect: answer.correct,
    };
  });

  return {
    results,
    total: attemptResult.totalQuestions,
    correctCount: attemptResult.totalCorrect,
    incorrectCount:
      attemptResult.totalQuestions -
      attemptResult.totalCorrect,
    percentage: attemptResult.score,
  };
}

//Convert persisted attempts into dashboard history
export function formatQuizHistory(attempts = []) {
  return [...attempts]
    .sort((a, b) =>
      new Date(a.completedAt) - new Date(b.completedAt)
      || a.attemptId - b.attemptId
    )
    .map((attempt) => ({
      ...formatAttemptResult([], attempt),
      attemptId: attempt.attemptId,
      quizId: attempt.quizId,
      attemptType: attempt.attemptType,
      parentAttemptId: attempt.parentAttemptId,
      completedAt: attempt.completedAt,
    }));
}