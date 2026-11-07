export default function ScoreSummary({ correct, total, percentage }) {
  return (
    <section className="results-section" aria-labelledby="score-heading">
      <h2 id="score-heading">Score Summary</h2>
      <p><strong>{correct}</strong> out of <strong>{total}</strong> correct</p>
      <p>Score: <strong>{percentage}%</strong></p>
    </section>
  );
}
