//Note: This is an extractive demo, not actual AI summarization. 
// It works best with English paragraphs containing complete sentences.
//Later, Gemini can generate proper summaries and key points.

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
  
  // Later, replace the implementation of this function
  // with a request to your Spring Boot AI endpoint.
  export async function getLessonSummary(lesson, signal) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, 1200);
  
      if (signal?.aborted) {
        clearTimeout(timer);
        reject(new DOMException("Cancelled", "AbortError"));
        return;
      }
  
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new DOMException("Cancelled", "AbortError"));
        },
        { once: true }
      );
    });
  
    return generateDemoSummary(lesson);
  }
  