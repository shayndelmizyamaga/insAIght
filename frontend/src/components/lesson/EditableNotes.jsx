
import { useState } from "react";
import "./editableNotes.css";

function EditableNotes({
  initialNotes,
  isExistingNote = false,
  onBack,
  onSave,
  onFinalize,
}) {
  const [summary, setSummary] = useState(
    initialNotes.summary || ""
  );

  const [keyPoints, setKeyPoints] = useState(
    initialNotes.keyPoints || []
  );

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Edit individual key points
  const handlePointChange = (index, value) => {
    setKeyPoints((previous) =>
      previous.map((point, i) =>
        i === index ? value : point
      )
    );
    setError("");
  };

  // Add another key point
  const handleAddPoint = () => {
    setKeyPoints((previous) => [...previous, ""]);
    setError("");
  };

  // Remove a key point
  const handleRemovePoint = (index) => {
    setKeyPoints((previous) =>
      previous.filter((_, i) => i !== index)
    );
    setError("");
  };

  // Prepare and validate notes
  const prepareNotes = () => {
    const cleanedSummary = summary.trim();

    const cleanedPoints = keyPoints
      .map((point) => point.trim())
      .filter(Boolean);

    if (!cleanedSummary) {
      setError("Please provide a summary before saving.");
      return null;
    }

    if (cleanedPoints.length === 0) {
      setError("Please provide at least one key point.");
      return null;
    }

    return {
      title: initialNotes.title,
      summary: cleanedSummary,
      keyPoints: cleanedPoints,
      isDemo: initialNotes.isDemo,
      finalized: true,
      finalizedAt: new Date().toISOString(),
    };
  };

  // Save changes without generating a quiz
  const handleSave = async () => {
    const notes = prepareNotes();
    if (!notes) return;

    setError("");
    setIsSaving(true);

    try {
      const success = await onSave(notes);

      if (!success) {
        setError("Unable to save notes. Please try again.");
      }
    } catch (err) {
      console.error("Save notes error:", err);
      setError("Unable to save notes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // Finalize and proceed to Quiz Generator
  const handleFinalize = async () => {
    const notes = prepareNotes();
    if (!notes) return;

    setError("");
    setIsSaving(true);

    try {
      const success = await onFinalize(notes);

      if (!success) {
        setError("Unable to finalize notes. Please try again.");
      }
    } catch (err) {
      console.error("Finalize notes error:", err);
      setError("Unable to finalize notes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="notes-page">
      <main className="notes-main">
        <div className="notes-header">
          <button
            type="button"
            className="notes-back"
            onClick={onBack}
            disabled={isSaving}
          >
            ← Back to Summary
          </button>

          <h1>Edit Your Notes</h1>
          <p>
            Review and refine your lesson summary
            before saving or generating a quiz.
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
              disabled={isSaving}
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
                    disabled={isSaving}
                    aria-label={`Key point ${index + 1}`}
                  />

                  {!isSaving && (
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

            {!isSaving && (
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

          <div className="notes-actions">
            <button
              type="button"
              className="notes-cancel"
              onClick={onBack}
              disabled={isSaving}
            >
              Back to Summary
            </button>

            {isExistingNote && (
              <button
                type="button"
                className="notes-cancel"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save Notes"}
              </button>
            )}

            <button
              type="button"
              className="notes-finalize"
              onClick={handleFinalize}
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : "Finalize & Generate Quiz →"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default EditableNotes;
