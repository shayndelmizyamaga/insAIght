
import "./summary.css";
import { useState } from "react";
import ExportNotesModal from "./ExportNotesModal";

function LessonSummary({
  result,
  loading,
  error,
  onBack,
  onRetry,
  onEdit,
  onGenerateQuiz,
  isFinalizedSaved = false,
  backLabel = "Back to Lesson",
}) {
  const [exportOpen, setExportOpen] = useState(false);
  return (
    <div className="summary-page">
      <main className="summary-main">
        <div className="summary-header">
          <button
            type="button"
            className="summary-back"
            onClick={onBack}
          >
            ← {backLabel}
          </button>

          <h1>{isFinalizedSaved ? "Finalized Notes" : "Lesson Summary"}</h1>
          <p>
            Review your lesson summary and key points.
          </p>
        </div>

        {loading && (
          <div
            className="summary-state"
            role="status"
            aria-live="polite"
          >
            <div className="summary-spinner" />
            <h2>Preparing your summary...</h2>
            <p>Please wait while we process your lesson.</p>
          </div>
        )}

        {!loading && error && (
          <div className="summary-state" role="alert">
            <h2>Unable to Generate Summary</h2>
            <p>{error}</p>
            <button type="button" onClick={onRetry}>
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && !result && (
          <div className="summary-state">
            <h2>No Summary Available</h2>
            <p>
              Submit a lesson to view its summary
              and key points.
            </p>
            <button type="button" onClick={onBack}>
              Add Lesson
            </button>
          </div>
        )}

        {!loading && !error && result && (
          <div className="summary-content">
            {result.isDemo && (
              <div className="summary-demo">
                <strong>Demo Output</strong>
                <p>
                  This summary uses sentences extracted
                  from your submitted lesson. AI
                  integration is not yet connected.
                </p>
              </div>
            )}

            <div className="summary-card">
              <span className="summary-label">
                LESSON MATERIAL
              </span>
              <h2>{result.title}</h2>
            </div>

            <div className="summary-card">
              <span className="summary-label">
                SUMMARY
              </span>
              <h2>Lesson Overview</h2>
              <p className="summary-text">
                {result.summary}
              </p>
            </div>

            <div className="summary-card">
              <span className="summary-label">
                KEY POINTS
              </span>
              <h2>Important Concepts</h2>

              <ul className="summary-points">
                {result.keyPoints.map((point, index) => (
                  <li key={index}>
                    <span className="point-number">
                      {index + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="summary-footer">
              <div className="summary-footer-copy">
                {isFinalizedSaved && <p className="summary-success" role="status">Notes successfully finalized!</p>}
                <p>Review the generated content before using it for studying.</p>
              </div>

              <div className="summary-footer-actions">
                <button type="button" onClick={onEdit}>
                  Edit Notes
                </button>
                {isFinalizedSaved && <button type="button" onClick={() => setExportOpen(true)}>Export Notes</button>}
                {isFinalizedSaved && <button type="button" onClick={onGenerateQuiz}>Generate Quiz</button>}
              </div>
            </div>
            {exportOpen && <ExportNotesModal note={result} onClose={() => setExportOpen(false)} />}
          </div>
        )}
      </main>
    </div>
  );
}

export default LessonSummary;
