export default function WeakTopics({ topics = [] }) {
  return (
    <section
      className="results-section weak-topics-section"
      aria-labelledby="weak-heading"
    >
      <div className="results-section-heading">
        <h2 id="weak-heading">Topics to Review</h2>

        <span className="topic-count">
          {topics.length} identified
        </span>
      </div>

      {topics.length === 0 ? (
        <div className="weak-topics-empty">
          <span className="weak-topics-check">✓</span>

          <div>
            <strong>No weak topics identified</strong>
            <p>Keep up the good work!</p>
          </div>
        </div>
      ) : (
        <>
          <p className="results-muted">
            Focus on these areas during your next
            practice session.
          </p>

          <ul className="weak-topic-list">
            {topics.map((topic) => (
              <li key={topic}>
                <span
                  className="weak-topic-icon"
                  aria-hidden="true"
                >
                  ↗
                </span>

                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}