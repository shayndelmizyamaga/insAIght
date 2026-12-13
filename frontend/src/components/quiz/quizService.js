import { apiFetch } from "../../utils/api";
import quizTemplates from "./quizTemplates.json";

class QuizAuthorizationError extends Error {}

export async function generateQuizWithProgress(payload, onStatus = () => {}) {
  try {
    const response = await apiFetch("/quiz/api/generate-stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let serverMessage = `Server returned HTTP ${response.status}`;
      try {
        const errBody = await response.json();
        if (errBody?.message || errBody?.error) {
          serverMessage = errBody.message || errBody.error;
        }
      } catch {
        const rawText = await response.text().catch(() => '');
        if (rawText) serverMessage = rawText;
      }
      throw new Error(serverMessage);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let currentEvent = "message";
    let generatedQuestions = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("event:")) {
          currentEvent = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          const data = line.slice(5).trim();
          if (!data) continue;

          if (currentEvent === "status") {
            onStatus(data);
          } else if (currentEvent === "complete") {
            generatedQuestions = JSON.parse(data);
          } else if (currentEvent === "error") {
            throw new Error(data);
          }
        } else if (line === "") {
          currentEvent = "message";
        }
      }
    }

    if (generatedQuestions && generatedQuestions.length > 0) {
      return generatedQuestions;
    }
    throw new Error("Stream ended without quiz questions.");
  } catch (err) {
    if (err instanceof QuizAuthorizationError) throw err;
    console.warn("Streaming quiz generation failed, falling back to local template:", err);
    onStatus("Server connection failed! Falling back to local quiz template...");
    return buildClientTemplateFallback(
      payload.notes,
      payload.numQuestions || 5,
      payload.questionType || "multiple-choice",
      payload.weakTopics || []
    );
  }
}

export function generateQuizFromNotes(payload, onStatus) {
  return generateQuizWithProgress(payload, onStatus);
}

function buildClientTemplateFallback(notes, count, questionType, weakTopics = []) {
  const snippet = (notes || "your study notes").trim().slice(0, 70);
  const pool =
    questionType === "true-false"
      ? quizTemplates.filter((t) => t.options.length === 2)
      : questionType === "multiple-choice"
        ? quizTemplates.filter((t) => t.options.length > 2)
        : quizTemplates;

  const activePool = pool.length > 0 ? pool : quizTemplates;
  const cleanWeakTopics = Array.isArray(weakTopics)
    ? weakTopics.map((t) => String(t).trim()).filter(Boolean)
    : [];

  return Array.from({ length: count }, (_, i) => {
    const tpl = activePool[i % activePool.length];
    const topic = cleanWeakTopics.length > 0
      ? cleanWeakTopics[i % cleanWeakTopics.length]
      : tpl.topic;

    return {
      id: i + 1,
      ephemeral: true,
      persisted: false,
      topic,
      question: tpl.questionTemplate.replace("{snippet}", `"${snippet}..."`),
      options: [...tpl.options],
      correctAnswer: tpl.correctAnswer ?? 0,
    };
  });
}