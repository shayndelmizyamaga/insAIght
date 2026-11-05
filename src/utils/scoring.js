
/**
 * Calculates quiz scores from submitted answers.
 * Compatible with QuizAnswer.jsx and quizService.js.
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
