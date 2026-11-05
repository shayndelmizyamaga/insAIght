export default function AnswerReview({ items }) {
  return (
    <section className="results-section" aria-labelledby="review-heading">
      <h2 id="review-heading">Answer Review</h2>
      {items.length === 0 ? <p>No answers to review.</p> : (
        <ol className="answer-list">
          {items.map((item) => (
            <li key={item.id}>
              <p><strong>{item.question}</strong></p>
              <p>Your answer: {item.selectedAnswer ?? 'Not answered'}</p>
              <p>Correct answer: {item.correctAnswer}</p>
              <p>Status: {item.isCorrect ? 'Correct' : 'Incorrect'}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
