/**
 * Sends finalized study notes to the Spring Boot backend (/quiz/api/generate),
 * which invokes Google Gemini AI, persists the quiz and questions to MySQL,
 * and returns the validated questions
 *
 * @param {string|object} finalizedNotes - The student's finalized summary and key points
 * @param {number} numQuestions - Number of questions to generate (1 to 10)
 * @param {AbortSignal} signal - Optional abort signal to cancel in-flight requests
 * @param {object} context - Additional metadata (userId, noteId, questionType)
 * @returns {Promise<Array>} Validated array of quiz question objects
 */

export async function generateQuizFromNotes(
  finalizedNotes,
  numQuestions = 5,
  signal,
  { userId = null, noteId = null, questionType = "multiple-choice" } = {}
) {
  if (!finalizedNotes) {
    throw new Error("No finalized notes available to generate quiz.");
  }

  // Extracts a clean title and combined notes text (summary + key points)
  let title = "Generated Quiz";
  let notesText = "";

  if (typeof finalizedNotes === "string") {
    notesText = finalizedNotes;
  } else if (typeof finalizedNotes === "object") {
    title = finalizedNotes.title || "Generated Quiz";
    const keyPointsText = Array.isArray(finalizedNotes.keyPoints)
      ? finalizedNotes.keyPoints.join("\n")
      : "";
    notesText = [finalizedNotes.summary, keyPointsText]
      .filter(Boolean)
      .join("\n\n");
  }

  // Sends a request to Spring Boot QuizController
  const response = await fetch("/quiz/api/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal,
    body: JSON.stringify({
      userId,
      noteId,
      title,
      notes: notesText,
      numQuestions: Math.max(1, Math.min(10, Number(numQuestions) || 5)),
      questionType,
    }),
  });

  // if (!response.ok) {
  //   const errorText = await response.text().catch(() => "");
  //   throw new Error(
  //     errorText || `Failed to generate quiz (HTTP ${response.status}).`
  //   );
  // }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    let cleanMessage = `Failed to generate quiz (HTTP ${response.status}).`;

    if (errorText) {
      try {
        // If the server returned a JSON error payload, extract only the short message
        const parsed = JSON.parse(errorText);
        cleanMessage = parsed.message || parsed.error || cleanMessage;
      } catch {
        // Plain-text error returned by QuizController's @ExceptionHandler
        cleanMessage = errorText;
      }
    }

    throw new Error(cleanMessage);
  }

  const generatedQuestions = await response.json();

  // Validate that the returned array matches the frontend quiz player schema
  const isValid =
    Array.isArray(generatedQuestions) &&
    generatedQuestions.length > 0 &&
    generatedQuestions.every(
      (q) =>
        q.id !== undefined &&
        q.topic &&
        q.question &&
        Array.isArray(q.options) &&
        q.correctAnswer !== undefined
    );

  if (!isValid) {
    throw new Error("Returned quiz questions failed schema validation.");
  }

  return generatedQuestions;
}

// import quizTemplates from './quizTemplates.json';

// /**
//  * Service to generate dynamic quiz questions based on notes and dynamic count selection.
//  */
// export async function generateQuizFromNotes(finalizedNotes, numQuestions = 5, signal) {
//   await new Promise((resolve) => setTimeout(resolve, 1000));

//   if (signal?.aborted) {
//     throw new Error("Generation aborted");
//   }

//   if (!finalizedNotes) {
//     throw new Error("No finalized notes available to generate quiz.");
//   }

//   let rawText = "";
//   if (typeof finalizedNotes === 'string') {
//     rawText = finalizedNotes;
//   } else if (typeof finalizedNotes === 'object') {
//     rawText = finalizedNotes.summary || finalizedNotes.title || JSON.stringify(finalizedNotes);
//   }

//   const snippet = rawText.length > 60 ? rawText.slice(0, 60) + '...' : rawText;

//   const count = Math.max(1, Math.min(10, numQuestions));
//   const generatedQuestions = [];

//   for (let i = 0; i < count; i++) {
//     const template = quizTemplates[i % quizTemplates.length];
//     const cycleNum = Math.floor(i / quizTemplates.length) + 1;
    
//     generatedQuestions.push({
//       id: i + 1,
//       topic: cycleNum > 1 ? `${template.topic} ${cycleNum}` : template.topic,
//       question: template.questionTemplate.replace('{snippet}', snippet),
//       options: [...template.options],
//       correctAnswer: template.correctAnswer
//     });
//   }

//   // Schema Validation
//   const isValid = generatedQuestions.every(
//     (q) => q.id && q.topic && q.question && Array.isArray(q.options) && q.correctAnswer !== undefined
//   );

//   if (!isValid) {
//     throw new Error("Returned quiz questions failed schema validation.");
//   }

//   return generatedQuestions;
// }