export default function AnswerReview({ items = [] }) {
  return (
    <section
      className="results-section answer-review-section"
      aria-labelledby="review-heading"
    >
      <div className="results-section-heading">
        <h2 id="review-heading">Answer Review</h2>

        <span className="topic-count">
          {items.length} questions
        </span>
      </div>

      <p className="results-muted">
        Review your answers and learn from your mistakes.
      </p>

      {items.length === 0 ? (
        <p>No answers to review.</p>
      ) : (
        <ol className="answer-list">
          {items.map((item, index) => {
            const unanswered = item.selectedAnswer == null;

            const status = unanswered
              ? 'unanswered'
              : item.isCorrect
                ? 'correct'
                : 'incorrect';

            const selectedAnswer = unanswered
              ? 'Not answered'
              : item.options?.[item.selectedAnswer]
                ?? 'Invalid answer';

            const correctAnswer =
              item.options?.[item.correctAnswer] ?? 'Unknown';

            const topic = item.topic?.trim();

            const reviewTopic = topic
              ? ` Review the topic: ${topic}.`
              : '';

            const feedback = unanswered
              ? `You skipped this question. The correct answer is ${correctAnswer}.${reviewTopic}`
              : item.isCorrect
                ? `Well done! You selected the correct answer.${topic ? ` Keep practicing ${topic}.` : ''}`
                : `Your selected answer is incorrect. The correct answer is ${correctAnswer}.${reviewTopic}`;

            return (
              <li
                key={item.id}
                className={`answer-card answer-card--${status}`}
              >
                <div className="answer-card-header">
                  <span className="answer-number">
                    Question {index + 1}
                  </span>

                  <span
                    className={`answer-status status--${status}`}
                  >
                    {unanswered
                      ? 'Unanswered'
                      : item.isCorrect
                        ? 'Correct'
                        : 'Incorrect'}
                  </span>
                </div>

                <h3 className="answer-question">
                  {item.question}
                </h3>

                {topic && (
                  <span className="answer-topic">
                    {topic}
                  </span>
                )}

                <div className="answer-comparison">
                  <div
                    className={`answer-value answer-value--${status}`}
                  >
                    <span>Your answer</span>
                    <strong>{selectedAnswer}</strong>
                  </div>

                  <div className="answer-value answer-value--correct">
                    <span>Correct answer</span>
                    <strong>{correctAnswer}</strong>
                  </div>
                </div>

                <div className="answer-feedback">
                  <strong>Feedback</strong>
                  <p>{feedback}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}