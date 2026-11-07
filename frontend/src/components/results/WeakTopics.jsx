export default function WeakTopics({ topics }) {
  return (
    <section className="results-section" aria-labelledby="weak-heading">
      <h2 id="weak-heading">Topics to Review</h2>
      {topics.length === 0 ? (
        <p>No weak topics identified.</p>
      ) : (
        <ul>{topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
      )}
    </section>
  );
}
