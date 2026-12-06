import { useState } from 'react';
import { generateQuizFromNotes } from './quizService';
import './quizGenerator.css';

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * ui for quiz generation from finalized lesson notes.
 */
export default function QuizGenerator({
  finalizedNotes,
  noteId = null,
  onQuizGenerated,
  onBack,
}) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionType, setQuestionType] = useState('multiple-choice');
  const [isGenerating, setIsGenerating] = useState(false);

  // status message (replaces the old statusLogs array)
  const [statusMessage, setStatusMessage] = useState('');
  const [isErrorStatus, setIsErrorStatus] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setIsErrorStatus(false);
    setStatusMessage('Connecting to quiz generator...');

    let hasFallbackStatus = false;

    try {
      const notes = typeof finalizedNotes === 'string'
        ? finalizedNotes
        : [
            finalizedNotes?.summary,
            ...(finalizedNotes?.keyPoints || []),
          ].filter(Boolean).join('\n');

      const questions = await generateQuizFromNotes(
        {
          noteId,
          title: finalizedNotes?.title || 'Generated Quiz',
          notes,
          numQuestions,
        },
        (newStatus) => {
          const isFallback = /reverting to template|template quiz|fallback/i.test(newStatus);
          const isWarning = /took too long|unavailable|cannot reach|failed|error/i.test(newStatus);

          if (isFallback) {
            hasFallbackStatus = true;
          }

          setIsErrorStatus(isWarning || isFallback);
          // Overwrite the single message so only one shows at a time
          setStatusMessage(newStatus);
        }
      );

      // Hold the final message on screen before entering the quiz:
      // 6 seconds if reverted to template quiz, 5 seconds if AI succeeded
      if (hasFallbackStatus) {
        setStatusMessage('Gemini API is currently busy. Reverting to template quiz...');
        await delay(6000);
      } else {
        setIsErrorStatus(false);
        setStatusMessage('Quiz ready! Starting in 5 seconds...');
        await delay(5000);
      }

      setIsGenerating(false);
      onQuizGenerated(questions);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setIsErrorStatus(true);
      setStatusMessage(`Error: ${message}`);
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

      {/* Single dynamic status line (replaces lines 95-103) */}
      {statusMessage && (
        <div className="quiz-status-feed" role="status" aria-live="polite">
          <p className={isErrorStatus ? 'status-fail' : 'status-step'}>
            {statusMessage}
          </p>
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
        {isGenerating
          ? 'Processing Notes with AI...'
          : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
      </button>

      {/* AI disclaimer footer */}
      <p style={{ marginTop: '12px', fontSize: '0.85rem', opacity: 0.75, textAlign: 'center' }}>
        Questions are AI-generated based on the given notes. The AI may get it wrong.
      </p>
    </div>
  );
}