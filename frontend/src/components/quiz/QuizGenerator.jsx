import { useState } from 'react';
import { generateQuizFromNotes } from './quizService';
import './quizGenerator.css';

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * UI component allowing students to configure and trigger AI quiz generation
 * from their finalized lesson notes.
 */
export default function QuizGenerator({
  finalizedNotes,
  userId = null,
  noteId = null,
  onQuizGenerated,
  onBack,
}) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionType, setQuestionType] = useState('multiple-choice');
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusLogs, setStatusLogs] = useState([]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setStatusLogs(["Connecting to quiz generator..."]);

    let hasFailureStatus = false;
    try {
      const notes = typeof finalizedNotes === 'string'
        ? finalizedNotes
        : [
            finalizedNotes?.summary,
            ...(finalizedNotes?.keyPoints || []),
          ].filter(Boolean).join("\n");
      const questions = await generateQuizFromNotes(
        {
          userId,
          noteId,
          title: finalizedNotes?.title || "Generated Quiz",
          notes,
          numQuestions,
        },
        (newStatus) => {
          if (/failed|fallback|error/i.test(newStatus)) {
            hasFailureStatus = true;
          }
          setStatusLogs((prev) => [...prev, newStatus]);
        }
      );

      await delay(hasFailureStatus ? 5000 : 600);
      setIsGenerating(false);
      onQuizGenerated(questions);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setStatusLogs((prev) => [...prev, `Error: ${message}`]);
      await delay(5000);
      setIsGenerating(false);
    }
  };

  return (
    <div className="quiz-card">
      <div className="quiz-card-header">
        <h2>Generate Quiz from Notes</h2>
        {onBack && (
          <button onClick={onBack} className="btn-secondary">
            Back to Notes
          </button>
        )}
      </div>

      <div className="source-preview">
        <strong>Source Material: </strong>
        {finalizedNotes
          ? (typeof finalizedNotes === 'string'
              ? finalizedNotes.slice(0, 100)
              : finalizedNotes.title || 'Finalized lesson notes ready.')
          : 'Using current lesson summary.'}
      </div>

      {statusLogs.length > 0 && (
        <div className="quiz-status-feed" role="status" aria-live="polite">
          {statusLogs.map((msg, idx) => (
            <p key={idx} className={msg.includes("failed!") ? "status-fail" : "status-step"}>
              {msg}
            </p>
          ))}
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Number of Questions (1 - 10):</label>
        <input
          type="number"
          min={1}
          max={10}
          value={numQuestions}
          onChange={(e) => setNumQuestions(Math.max(1, Math.min(10, Number(e.target.value))))}
          className="form-control"
        />
      </div>

      <div className="form-group">
        <label className="form-label">Question Type</label>
        <select
          value={questionType}
          onChange={(e) => setQuestionType(e.target.value)}
          className="form-control"
        >
          <option value="multiple-choice">Multiple Choice</option>
          <option value="true-false">True / False</option>
          <option value="mixed">Mixed Types</option>
        </select>
      </div>

      <button onClick={handleGenerate} disabled={isGenerating} className="btn-primary">
        {isGenerating ? 'Processing Notes with AI...' : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
      </button>
    </div>
  );
}