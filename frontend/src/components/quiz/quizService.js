import quizTemplates from './quizTemplates.json';

/**
 * Service to generate dynamic quiz questions based on notes and dynamic count selection.
 */
export async function generateQuizFromNotes(finalizedNotes, numQuestions = 5, signal) {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  if (signal?.aborted) {
    throw new Error("Generation aborted");
  }

  if (!finalizedNotes) {
    throw new Error("No finalized notes available to generate quiz.");
  }

  let rawText = "";
  if (typeof finalizedNotes === 'string') {
    rawText = finalizedNotes;
  } else if (typeof finalizedNotes === 'object') {
    rawText = finalizedNotes.summary || finalizedNotes.title || JSON.stringify(finalizedNotes);
  }

  const snippet = rawText.length > 60 ? rawText.slice(0, 60) + '...' : rawText;

  const count = Math.max(1, Math.min(10, numQuestions));
  const generatedQuestions = [];

  for (let i = 0; i < count; i++) {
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