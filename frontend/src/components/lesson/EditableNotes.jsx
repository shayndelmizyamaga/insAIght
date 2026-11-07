
import { useState } from "react";
import "./editableNotes.css";

function EditableNotes({ initialNotes, onBack, onFinalize }) {
  const [summary, setSummary] = useState(
    initialNotes.summary || ""
  );

  const [keyPoints, setKeyPoints] = useState(
    initialNotes.keyPoints || []
  );

  const [error, setError] = useState("");
  const [finalized, setFinalized] = useState(
    Boolean(initialNotes.finalized)
  );

  const handlePointChange = (index, value) => {
    setKeyPoints((previous) =>
      previous.map((point, i) =>
        i === index ? value : point
      )
    );
    setError("");
  };

  const handleAddPoint = () => {
    setKeyPoints((previous) => [...previous, ""]);
    setError("");
  };

  const handleRemovePoint = (index) => {
    setKeyPoints((previous) =>
      previous.filter((_, i) => i !== index)
    );
    setError("");
  };

  const handleFinalize = () => {
    const cleanedSummary = summary.trim();
    const cleanedPoints = keyPoints
      .map((point) => point.trim())
      .filter(Boolean);

    if (!cleanedSummary) {
      setError("Please provide a summary before finalizing.");
      return;
    }

    if (cleanedPoints.length === 0) {
      setError("Please provide at least one key point.");
      return;
    }

    const notes = {
      title: initialNotes.title,
      summary: cleanedSummary,
      keyPoints: cleanedPoints,
      isDemo: initialNotes.isDemo,
      finalized: true,
      finalizedAt: new Date().toISOString(),
    };

    setError("");
    setFinalized(true);
    onFinalize(notes);
  };

  return (
    <div className="notes-page">
      <main className="notes-main">
        <div className="notes-header">
          <button
            type="button"
            className="notes-back"
            onClick={onBack}
          >
            ← Back to Summary
          </button>

          <h1>Edit Your Notes</h1>
          <p>
            Review and refine your lesson summary
            before finalizing it.
          </p>
        </div>

        <div className="notes-content">
          {initialNotes.isDemo && (
            <div className="notes-demo">
              <strong>Demo Output</strong>
              <p>
                These notes were prepared using
                simulated summary generation.
                Review their accuracy before finalizing.
              </p>
            </div>
          )}

          <div className="notes-card">
            <span className="notes-label">
              LESSON MATERIAL
            </span>
            <h2>{initialNotes.title}</h2>
          </div>

          <div className="notes-card">
            <span className="notes-label">
              EDIT SUMMARY
            </span>
            <h2>Lesson Overview</h2>

            <textarea
              className="notes-textarea"
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                setError("");
              }}
              rows={9}
              disabled={finalized}
              aria-label="Edit lesson summary"
            />

            <p className="notes-hint">
              You can correct inaccurate information
              or improve the wording.
            </p>
          </div>

          <div className="notes-card">
            <span className="notes-label">
              EDIT KEY POINTS
            </span>
            <h2>Important Concepts</h2>

            <div className="notes-points">
              {keyPoints.map((point, index) => (
                <div className="notes-point" key={index}>
                  <span className="notes-number">
                    {index + 1}
                  </span>

                  <textarea
                    value={point}
                    onChange={(e) =>
                      handlePointChange(index, e.target.value)
                    }
                    rows={2}
                    disabled={finalized}
                    aria-label={`Key point ${index + 1}`}
                  />

                  {!finalized && (
                    <button
                      type="button"
                      className="notes-remove"
                      onClick={() => handleRemovePoint(index)}
                      aria-label={`Remove key point ${index + 1}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!finalized && (
              <button
                type="button"
                className="notes-add"
                onClick={handleAddPoint}
              >
                + Add Key Point
              </button>
            )}
          </div>

          {error && (
            <p className="notes-error" role="alert">
              {error}
            </p>
          )}

          {finalized && (
            <p className="notes-success" role="status">
              Your notes have been finalized successfully!
            </p>
          )}

          <div className="notes-actions">
            <button
              type="button"
              className="notes-cancel"
              onClick={onBack}
            >
              Back to Summary
            </button>

            <button
              type="button"
              className="notes-finalize"
              onClick={handleFinalize}
              disabled={finalized}
            >
              {finalized ? "Finalized ✓" : "Finalize Notes"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default EditableNotes;
