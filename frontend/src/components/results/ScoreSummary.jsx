export default function ScoreSummary({
  correct,
  total,
  percentage,
}) {
  const incorrect = total - correct;

  const score = Math.min(
    100,
    Math.max(0, Number(percentage) || 0)
  );

  const message =
    score === 100
      ? 'Excellent work!'
      : score >= 75
        ? 'Great job!'
        : score >= 50
          ? 'Good progress!'
          : 'Keep practicing!';

  return (
    <section
      className="results-section score-summary"
      aria-labelledby="score-heading"
    >
      <h2 id="score-heading">Score Summary</h2>

      <div className="score-summary-main">
        <div
          className="score-ring"
          style={{ '--score': `${score}%` }}
          role="img"
          aria-label={`Quiz score: ${score}%`}
        >
          <div className="score-ring-inner">
            <strong>{score}%</strong>
            <span>Quiz score</span>
          </div>
        </div>

        <div className="score-summary-message">
          <h3>{message}</h3>

          <p>
            You answered <strong>{correct}</strong> out of{' '}
            <strong>{total}</strong> questions correctly.
          </p>

          <p>
            {score === 100
              ? 'You answered every question correctly.'
              : 'Review your weak topics to improve your understanding.'}
          </p>
        </div>
      </div>

      <div className="score-stats">
        <div className="score-stat">
          <strong>{total}</strong>
          <span>Total questions</span>
        </div>

        <div className="score-stat stat-correct">
          <strong>{correct}</strong>
          <span>Correct</span>
        </div>

        <div className="score-stat stat-incorrect">
          <strong>{incorrect}</strong>
          <span>Incorrect / skipped</span>
        </div>
      </div>
    </section>
  );
}