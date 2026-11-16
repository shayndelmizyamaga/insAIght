
/**
 * J3: Identify topics from incorrectly answered questions.
 */
export function identifyWeakTopics(results = []) {
  return [
    ...new Set(
      results
        .filter((item) => !item.isCorrect)
        .map((item) => item.topic)
        .filter(Boolean)
    ),
  ];
}
