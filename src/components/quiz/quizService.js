import quizTemplates from './quizTemplates.json';

/**
 * Service Class to generate quiz questions based on notes and question count
 */
export async function generateQuizFromNotes(finalizedNotes, numQuestions = 5, signal) {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  if (signal?.aborted) {
    throw new Error("Generation aborted");
  }

  if (!finalizedNotes) {
    throw new Error("No finalized notes available to generate quiz.");
  }

  const notesText = typeof finalizedNotes === 'string' 
    ? finalizedNotes 
    : JSON.stringify(finalizedNotes);
  const snippet = notesText.length > 60 ? notesText.slice(0, 60) + '...' : notesText;

  // Cap requested question count to max 10
  const count = Math.max(1, Math.min(10, numQuestions));
  const generatedQuestions = [];

  for (let i = 0; i < count; i++) {
    // Read from template array (cycles smoothly if count exceeds template list length)
    const template = quizTemplates[i % quizTemplates.length];
    const cycleNum = Math.floor(i / quizTemplates.length) + 1;

    generatedQuestions.push({
      id: i + 1,
      topic: cycleNum > 1 ? `${template.topic} ${cycleNum}` : template.topic,
      question: template.questionTemplate.replace('{snippet}', snippet),
      options: [...template.options],
      correctAnswer: template.correctAnswer
    });
  }

  // Schema Validation
  const isValid = generatedQuestions.every(
    (q) => q.id && q.topic && q.question && Array.isArray(q.options) && q.correctAnswer !== undefined
  );

  if (!isValid) {
    throw new Error("Returned quiz questions failed schema validation.");
  }

  return generatedQuestions;
}