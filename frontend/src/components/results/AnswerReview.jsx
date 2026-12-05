
export default function AnswerReview({ items = [] }) {
  return (
    <section
      className="results-section"
      aria-labelledby="review-heading"
    >
      <h2 id="review-heading">Answer Review</h2>

      {items.length === 0 ? (
        <p>No answers to review.</p>
      ) : (
        <ol className="answer-list">
          {items.map((item) => {
            // Convert numeric indices into readable answers.
            const selectedAnswer =
              item.selectedAnswer == null
                ? "Not answered"
                : item.options?.[item.selectedAnswer] ?? "Invalid answer";

            const correctAnswer =
              item.options?.[item.correctAnswer] ?? "Unknown";

            const topic = item.topic?.trim();
            const reviewTopic = topic ? ` Review the topic: ${topic}.` : "";
            const feedback = item.selectedAnswer == null
              ? `You skipped this question. The correct answer is ${correctAnswer}.${reviewTopic}`
              : item.isCorrect
                ? `Well done! You selected the correct answer.${topic ? ` Keep practicing ${topic}.` : ""}`
                : `Your selected answer is incorrect. The correct answer is ${correctAnswer}.${reviewTopic}`;

            return (
              <li key={item.id}>
                <p>
                  <strong>{item.question}</strong>
                </p>

                <p>Your answer: {selectedAnswer}</p>

                <p>Correct answer: {correctAnswer}</p>

                <p>
                  Status: {item.selectedAnswer == null ? "Unanswered" : item.isCorrect ? "Correct" : "Incorrect"}
                </p>

                <p><strong>Feedback:</strong> {feedback}</p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
