import { apiFetch } from "../../utils/api";

// Resolve the persisted quiz ID without modifying quiz generation.
export async function resolveQuizId(noteId, questions) {
  if (!noteId || !questions?.length) {
    throw new Error("Missing note or quiz questions.");
  }

  if (questions.some(q => q.ephemeral || q.persisted === false)) {
    throw new Error("Temporary quizzes cannot be saved as attempts.");
  }

  const response = await apiFetch(
    `/quiz/api/getQuizzesByNote/${noteId}`
  );

  if (!response.ok) {
    throw new Error("Failed to retrieve persisted quizzes.");
  }

  const quizzes = await response.json();
  const questionIds = new Set(questions.map(q => q.id));

  const matches = quizzes.filter(quiz => {
    const savedQuestions = JSON.parse(quiz.questionsJson);
    const savedIds = new Set(savedQuestions.map(q => q.id));

    return (
      savedQuestions.length === questions.length &&
      questionIds.size === questions.length &&
      savedIds.size === questionIds.size &&
      [...questionIds].every(id => savedIds.has(id))
    );
  });

  if (matches.length !== 1) {
    throw new Error("Unable to uniquely identify the saved quiz.");
  }

  return matches[0].quizId;
}

// Submit an original attempt or retake.
export async function submitAttempt(
  quizId,
  questions,
  answers,
  parentAttemptId = null
) {
  const payload = {
    quizId,
    parentAttemptId,
    questionIds: questions.map(q => q.id),
    answers: questions.map(q => ({
      questionId: q.id,
      selectedIndex: answers[q.id] ?? null,
    })),
  };

  const response = await apiFetch("/attempt/api/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Attempt submission failed (${response.status}).`);
  }

  return response.json();
}

// Retrieve an individual attempt result.
export async function getAttemptResult(attemptId) {
  const response = await apiFetch(
    `/attempt/api/getResult/${attemptId}`
  );

  if (!response.ok) {
    throw new Error("Failed to retrieve attempt result.");
  }

  return response.json();
}

// Retrieve persistent quiz history.
export async function getQuizHistory(userId) {
  const response = await apiFetch(
    `/attempt/api/getResultsByUser/${userId}`
  );

  if (!response.ok) {
    throw new Error("Failed to retrieve quiz history.");
  }

  return response.json();
}