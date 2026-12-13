import React, { useEffect, useRef, useState } from 'react';
import './quizAnswering.css';

export default function QuizAnswering({
  questions = [],
  isSubmitting = false,
  onSubmitQuiz,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [validationError, setValidationError] = useState('');
  const [showUnansweredConfirm, setShowUnansweredConfirm] = useState(false);
  const submitLockRef = useRef(false);

  // this frees the local submit lock if the parent submission fails and resets isSubmitting
  useEffect(() => {
    if (!isSubmitting) {
      submitLockRef.current = false;
    }
  }, [isSubmitting]);

  if (!Array.isArray(questions) || questions.length === 0) {
    return (
      <div className="answering-card" role="alert">
        <h3 className="question-title">No Quiz Questions Available</h3>
        <p>Generate a quiz from your finalized notes before starting.</p>
      </div>
    );
  }

  const safeIndex = Math.min(currentIndex, questions.length - 1);
  const currentQuestion = questions[safeIndex];
  const options = Array.isArray(currentQuestion.options) ? currentQuestion.options : [];
  const isTrueFalse =
    options.length === 2 &&
    options.some((opt) => String(opt).trim().toLowerCase() === 'true');
  const questionTypeLabel = isTrueFalse ? 'True / False' : 'Multiple Choice';

  const isAnswered = (question) => {
    const chosen = selectedAnswers[question.id];
    const opts = Array.isArray(question.options) ? question.options : [];
    return Number.isInteger(chosen) && chosen >= 0 && chosen < opts.length;
  };

  const unansweredIndices = questions
    .map((q, idx) => (!isAnswered(q) ? idx : -1))
    .filter((idx) => idx !== -1);

  const answeredCount = questions.length - unansweredIndices.length;
  const locked = isSubmitting || submitLockRef.current;

  const handleOptionSelect = (optionIndex) => {
    if (locked) return;
    setValidationError('');
    setShowUnansweredConfirm(false);
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const buildValidatedAnswers = () => {
    const sanitized = {};
    for (const q of questions) {
      const chosen = selectedAnswers[q.id];
      if (chosen === undefined || chosen === null) continue;
      const opts = Array.isArray(q.options) ? q.options : [];
      if (!Number.isInteger(chosen) || chosen < 0 || chosen >= opts.length) {
        return null;
      }
      sanitized[q.id] = chosen;
    }
    return sanitized;
  };

  const executeSubmit = (validatedAnswers) => {
    if (locked || !onSubmitQuiz) return;
    submitLockRef.current = true;
    setShowUnansweredConfirm(false);
    setValidationError('');
    onSubmitQuiz(validatedAnswers);
  };

  const handleAttemptSubmit = () => {
    if (locked) return;

    const validatedAnswers = buildValidatedAnswers();
    if (!validatedAnswers) {
      setValidationError('One or more selected answers are invalid. Please re-select your choice.');
      return;
    }

    if (unansweredIndices.length > 0 && !showUnansweredConfirm) {
      setShowUnansweredConfirm(true);
      return;
    }

    executeSubmit(validatedAnswers);
  };

  return (
    <div className="answering-card">
      <div className="answering-header">
        <span>
          Question {safeIndex + 1} of {questions.length} ({answeredCount}/{questions.length} answered)
        </span>
        <span>
          {questionTypeLabel} · Topic: {currentQuestion.topic || 'General'}
        </span>
      </div>

      {/* Question Nav */}
      <div
        aria-label="Question navigation"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          marginBottom: '16px',
        }}
      >
        {questions.map((q, idx) => {
          const answered = isAnswered(q);
          const isCurrent = idx === safeIndex;
          return (
            <button
              key={q.id ?? idx}
              type="button"
              disabled={locked}
              onClick={() => {
                setCurrentIndex(idx);
                setShowUnansweredConfirm(false);
              }}
              aria-label={`Question ${idx + 1}${answered ? ' (answered)' : ' (unanswered)'}`}
              aria-current={isCurrent ? 'step' : undefined}
              style={{
                minWidth: '32px',
                height: '32px',
                padding: '0 8px',
                borderRadius: '6px',
                border: isCurrent ? '2px solid #4F46E5' : '1px solid #D1D5DB',
                backgroundColor: answered ? '#EEF2FF' : 'transparent',
                fontWeight: isCurrent || answered ? '600' : '400',
                cursor: locked ? 'not-allowed' : 'pointer',
              }}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <h3 className="question-title">{currentQuestion.question}</h3>

      <div className="options-container">
        {options.map((option, idx) => {
          const isSelected = selectedAnswers[currentQuestion.id] === idx;
          const prefix = isTrueFalse ? '' : `${String.fromCharCode(65 + idx)}. `;
          return (
            <button
              key={idx}
              type="button"
              disabled={locked}
              onClick={() => handleOptionSelect(idx)}
              aria-pressed={isSelected}
              className={`option-btn ${isSelected ? 'selected' : ''}`}
            >
              {prefix}{option}
            </button>
          );
        })}
      </div>

      {validationError && (
        <p role="alert" style={{ color: '#DC2626', marginBottom: '12px', fontSize: '0.9rem' }}>
          {validationError}
        </p>
      )}

      {showUnansweredConfirm && (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            marginBottom: '16px',
            borderRadius: '8px',
            border: '1px solid #F59E0B',
            backgroundColor: '#FFFBEB',
            color: '#92400E',
            fontSize: '0.9rem',
          }}
        >
          <p style={{ margin: '0 0 10px 0', fontWeight: '600' }}>
            You have {unansweredIndices.length} unanswered question
            {unansweredIndices.length > 1 ? 's' : ''} (
            {unansweredIndices.map((i) => `#${i + 1}`).join(', ')}). Unanswered items will be marked incorrect.
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-nav-back"
              disabled={locked}
              onClick={() => {
                setCurrentIndex(unansweredIndices[0]);
                setShowUnansweredConfirm(false);
              }}
            >
              Jump to Question #{unansweredIndices[0] + 1}
            </button>
            <button
              type="button"
              className="btn-submit"
              disabled={locked}
              onClick={() => {
                const validated = buildValidatedAnswers();
                if (validated) executeSubmit(validated);
              }}
            >
              {locked ? 'Submitting...' : 'Submit Anyway'}
            </button>
          </div>
        </div>
      )}

      <div className="nav-actions">
        <button
          type="button"
          onClick={() => {
            setCurrentIndex((prev) => Math.max(0, prev - 1));
            setShowUnansweredConfirm(false);
          }}
          disabled={safeIndex === 0 || locked}
          className="btn-nav-back"
        >
          Back
        </button>

        {safeIndex === questions.length - 1 ? (
          <button
            type="button"
            onClick={handleAttemptSubmit}
            disabled={locked}
            className="btn-submit"
          >
            {locked ? 'Submitting...' : 'Submit Quiz'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
              setShowUnansweredConfirm(false);
            }}
            disabled={locked}
            className="btn-nav-next"
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
}