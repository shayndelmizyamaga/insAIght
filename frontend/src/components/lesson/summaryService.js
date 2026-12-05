import { apiFetch } from "../../utils/api";

const SUMMARY_DEADLINE_MS = 30_000;
const AI_UNAVAILABLE_STATUSES = [502, 503, 504];

const STOP_WORDS = new Set([
    "about", "after", "also", "and", "are", "because",
    "been", "before", "but", "can", "could", "does",
    "each", "for", "from", "have", "into", "more",
    "most", "not", "that", "the", "their", "there",
    "these", "they", "this", "those", "was", "were",
    "what", "when", "where", "which", "with", "your",
    "you", "its", "will", "has", "had", "than", "then"
  ]);
  
  function getSentences(text) {
    return text
      .replace(/\r\n/g, "\n")
      .split(/(?<=[.!?])\s+|\n+/)
      .map((sentence) => sentence.trim())
      .filter(Boolean);
  }
  
  function getKeywords(text) {
    const words = text.toLowerCase().match(/[a-z]{3,}/g) || [];
    const frequency = {};
  
    words.forEach((word) => {
      if (!STOP_WORDS.has(word)) {
        frequency[word] = (frequency[word] || 0) + 1;
      }
    });
  
    return Object.entries(frequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([word]) => word);
  }
  
  export function generateDemoSummary(lesson) {
    const content = lesson?.content?.trim();
  
    if (!content) {
      throw new Error("No lesson content was provided.");
    }
  
    const sentences = getSentences(content);
    const keywords = getKeywords(content);
  
    const scored = sentences.map((sentence, index) => {
      const words = new Set(
        sentence.toLowerCase().match(/[a-z]{3,}/g) || []
      );
  
      const score = keywords.reduce(
        (total, keyword) =>
          total + (words.has(keyword) ? 1 : 0),
        0
      );
  
      return { sentence, index, score };
    });
  
    const ranked = [...scored].sort(
      (a, b) => b.score - a.score || a.index - b.index
    );
  
    const summary = ranked
      .slice(0, 3)
      .sort((a, b) => a.index - b.index)
      .map((item) => item.sentence)
      .join(" ");
  
    const keyPoints = ranked
      .slice(0, 5)
      .sort((a, b) => a.index - b.index)
      .map((item) => item.sentence);
  
    return {
      title: lesson.title || "Untitled Lesson",
      summary,
      keyPoints,
      isDemo: true,
    };
  }
  
async function requestLessonDraft(lesson, signal) {
  const response = await apiFetch("/note/api/generateDraft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ materialId: lesson.materialId }),
    signal,
  });

  if (AI_UNAVAILABLE_STATUSES.includes(response.status)) return null;
  if (response.status === 401) throw new Error("Your session has expired. Please log in again.");
  if (response.status === 403) throw new Error("You do not have permission to summarize this lesson.");
  if (response.status === 404) throw new Error("This lesson is unavailable. Open one of your own saved lessons.");
  if (response.status === 400) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || "Check your lesson text before generating a summary.");
  }
  if (!response.ok) throw new Error("Unable to generate a summary. Please try again.");

  const draft = await response.json();
  if (
    typeof draft?.summary !== "string" || !draft.summary.trim()
    || !Array.isArray(draft.keyPoints) || draft.keyPoints.length === 0
    || draft.keyPoints.some((point) => typeof point !== "string" || !point.trim())
  ) {
    return null;
  }

  return {
    title: draft.title || lesson.title || "Untitled Lesson",
    summary: draft.summary,
    keyPoints: draft.keyPoints,
    isDemo: false,
  };
}

export async function getLessonSummary(lesson, signal) {
  signal?.throwIfAborted();
  if (!Number.isInteger(lesson?.materialId) || lesson.materialId <= 0) {
    throw new Error("Save the lesson before generating a summary.");
  }

  const deadline = new AbortController();
  const requestSignal = signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal;
  const timer = setTimeout(() => deadline.abort(), SUMMARY_DEADLINE_MS);
  // Also stop waiting if the API helper is still preparing the CSRF request.
  let rejectOnAbort;
  const cancellation = new Promise((_, reject) => {
    rejectOnAbort = () => reject(requestSignal.reason);
    requestSignal.addEventListener("abort", rejectOnAbort, { once: true });
  });

  try {
    const draft = await Promise.race([requestLessonDraft(lesson, requestSignal), cancellation]);
    requestSignal.throwIfAborted();
    return draft ?? generateDemoSummary(lesson);
  } catch (error) {
    signal?.throwIfAborted();
    if (deadline.signal.aborted || error instanceof TypeError || error instanceof SyntaxError) {
      return generateDemoSummary(lesson);
    }
    throw error;
  } finally {
    clearTimeout(timer);
    requestSignal.removeEventListener("abort", rejectOnAbort);
  }
}
