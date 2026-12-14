import { useEffect, useMemo, useState } from 'react';
import { generateQuizFromNotes } from './quizService';
import { apiFetch } from '../../utils/api';
import './quizGenerator.css';

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * allows students to pick any saved note and generate a quiz with ai. This is frontend ver
 * (either the notes or practicing weak topics).
 */
export default function QuizGenerator({
  finalizedNotes,
  noteId = null,
  weakTopicData = null,
  initialTargetedTopics = [],
  onQuizGenerated,
  onBack,
}) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionType, setQuestionType] = useState('multiple-choice');
  const [isGenerating, setIsGenerating] = useState(false);
  const [targetWeakOnly, setTargetWeakOnly] = useState(
    Array.isArray(initialTargetedTopics) && initialTargetedTopics.length > 0
  );

  // Available notes fetched from the backend so the user can choose any note
  const [availableNotes, setAvailableNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState(noteId ?? '');
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);

  // Single active status message
  const [statusMessage, setStatusMessage] = useState('');
  const [isErrorStatus, setIsErrorStatus] = useState(false);
  const [notesError, setNotesError] = useState("");

  // Fetch all owned notes + materials on mount so deleted/stale noteIds are never used
  useEffect(() => {
    let isMounted = true;

    async function loadNotesAndMaterials() {
      setIsLoadingNotes(true);
      try {
        setNotesError(""); //clears any prev error msg

        const [notesRes, materialsRes] = await Promise.all([
          apiFetch('/note/api/getAllNotes'),
          apiFetch('/material/api/getAllMaterials'),
        ]);

        // check both responses before tryin to read
        if (!notesRes.ok || !materialsRes.ok) {
          throw new Error("Could not load your saved notes.");
        }

        const notesData = await notesRes.json();
        const materialsData = await materialsRes.json();

        const titleByMaterialId = new Map(
          materialsData.map((m) => [m.materialId ?? m.id, m.title])
        );

        const formattedNotes = notesData.map((n) => {
          const id = n.noteId ?? n.id;
          const matTitle = titleByMaterialId.get(n.materialId);
          return {
            noteId: id,
            title: matTitle || `Note #${id}`,
            summary: n.summary || '',
            keyPoints: Array.isArray(n.keyPoints)
              ? n.keyPoints
              : typeof n.keyPoints === 'string'
                ? n.keyPoints.split('\n').filter(Boolean)
                : [],
            isFinalized: Boolean(n.isFinalized),
          };
        });

        if (!isMounted) return;

        setAvailableNotes(formattedNotes);

        const passedIdExists = formattedNotes.some(
          (n) => String(n.noteId) === String(noteId)
        );

        if (passedIdExists) {
          setSelectedNoteId(String(noteId));
        } else if (formattedNotes.length > 0) {
          setSelectedNoteId(String(formattedNotes[0].noteId));
        } else {
          setSelectedNoteId('');
        }
      } catch (err) {
        if (!isMounted) return;
        setNotesError(err.message || "Could not load your saved notes.");
        setSelectedNoteId(noteId ? String(noteId) : "");
      } finally {
        if (isMounted) setIsLoadingNotes(false);
      }
    }

    loadNotesAndMaterials();
    return () => {
      isMounted = false;
    };
  }, [noteId]);

  const activeNote = availableNotes.find(
    (n) => String(n.noteId) === String(selectedNoteId)
  );

  // Resolve weak topics for the currently selected note (combining persisted weakTopicData + any session topics)
  const noteWeakTopicEntries = useMemo(() => {
    const persisted = Array.isArray(weakTopicData?.weakTopics)
      ? weakTopicData.weakTopics.filter(
          (wt) =>
            selectedNoteId !== '' &&
            String(wt.noteId) === String(selectedNoteId) &&
            wt.topic
        )
      : [];

    const byTopic = new Map(
      persisted.map((wt) => [
        wt.topic.trim(),
        { topic: wt.topic.trim(), accuracy: wt.accuracy },
      ])
    );

    if (
      Array.isArray(initialTargetedTopics) &&
      (selectedNoteId === '' || String(selectedNoteId) === String(noteId ?? ''))
    ) {
      for (const rawTopic of initialTargetedTopics) {
        const clean = String(rawTopic || '').trim();
        if (clean && !byTopic.has(clean)) {
          byTopic.set(clean, { topic: clean, accuracy: null });
        }
      }
    }

    return Array.from(byTopic.values());
  }, [weakTopicData, selectedNoteId, initialTargetedTopics, noteId]);

  const activeWeakTopicNames = noteWeakTopicEntries.map((entry) => entry.topic);
  const hasWeakTopics = activeWeakTopicNames.length > 0;
  const effectiveTargeted = targetWeakOnly && hasWeakTopics;

  const handleGenerate = async (e) => {

    e.preventDefault();
    setIsGenerating(true);
    setIsErrorStatus(false);
    setStatusMessage(
      effectiveTargeted
        ? 'Connecting to AI for targeted weak-topic practice...'
        : 'Connecting to quiz generator...'
    );

    let hasFallbackStatus = false;

    try {
      const notes = activeNote
        ? [activeNote.summary, ...activeNote.keyPoints].filter(Boolean).join('\n')
        : typeof finalizedNotes === 'string'
          ? finalizedNotes
          : [
              finalizedNotes?.summary,
              ...(finalizedNotes?.keyPoints || []),
            ].filter(Boolean).join('\n');

      const resolvedNoteId = activeNote ? Number(activeNote.noteId) : null;
      const baseTitle = activeNote?.title || finalizedNotes?.title || 'Generated Quiz';
      const resolvedTitle = effectiveTargeted
        ? `${baseTitle} (Targeted Practice)`
        : baseTitle;

      const payload = {
        noteId: resolvedNoteId,
        title: resolvedTitle,
        notes,
        numQuestions,
        questionType,

        //send topics only when the targeted weak topics is active
        ...(effectiveTargeted ? { weakTopics: activeWeakTopicNames } : {}),
      };

      const questions = await generateQuizFromNotes(
        payload,
        (newStatus) => {
          const isFallback = /reverting to template|template quiz|fallback/i.test(newStatus);
          const isWarning = /took too long|unavailable|cannot reach|failed|error/i.test(newStatus);

          if (isFallback) {
            hasFallbackStatus = true;
          }

          setIsErrorStatus(isWarning || isFallback);
          setStatusMessage(newStatus);
        }
      );

      if (hasFallbackStatus) {
        setStatusMessage('The Gemini API is currently busy. Reverting to template quiz...');
        await delay(5000);
      } else {
        setIsErrorStatus(false);
        setStatusMessage('Quiz ready! Quiz starts in 5 seconds...');
        await delay(5000);
      }

      setIsGenerating(false);

      onQuizGenerated(questions, {
        // App uses this ID to find the saved quiz for the selected note.
        noteId: resolvedNoteId,
        // Tell App whether weak-topic mode was active.
        isTargeted: effectiveTargeted,
        // Keep the topics that were included in the generation request.
        weakTopics: effectiveTargeted ? activeWeakTopicNames : [],
      });
    } catch (err) {
      //this catch handles quiz gen errors, NOT note-loading errors
      const message = err instanceof Error ? err.message : String(err);

      setIsErrorStatus(true);
      setStatusMessage(message);

      await delay(5000);
      setIsGenerating(false);
    }
  };

  const hasNoNotes = !isLoadingNotes && availableNotes.length === 0 && !finalizedNotes;

  return (
    <div className="quiz-card">
      <div className="quiz-card-header">
        <h2>{effectiveTargeted ? 'Generate Targeted Weak-Topic Quiz' : 'Generate Quiz from Notes'}</h2>
        {onBack && (
          <button onClick={onBack} className="btn-secondary">
            Back to Notes
          </button>
        )}
      </div>

      {/* Source Material Selector */}
      <div className="form-group">
        <label className="form-label">Source Material:</label>
        {isLoadingNotes ? (
          <div className="source-preview">Loading saved notes...</div>
        ) : availableNotes.length > 0 ? (
          <select
            value={selectedNoteId}
            onChange={(e) => {
              setSelectedNoteId(e.target.value);
              setStatusMessage('');
              setIsErrorStatus(false);
            }}
            disabled={isGenerating}
            className="form-control"
          >
            {availableNotes.map((n) => (
              <option key={n.noteId} value={String(n.noteId)}>
                {n.title} {n.isFinalized ? '' : '(Draft)'}
              </option>
            ))}
          </select>
        ) : (
          <div className="source-preview">
            {finalizedNotes
              ? (typeof finalizedNotes === 'string'
                  ? finalizedNotes.slice(0, 100)
                  : finalizedNotes.title || 'Using current lesson summary.')
              : 'No saved notes found. Create and save a note first.'}
          </div>
        )}
      </div>

      {notesError && <p role="alert">{notesError}</p>}

      {/* K9: Targeted Weak-Topic Practice Toggle & Preview */}
      {hasWeakTopics && (
        <div
          className="form-group"
          style={{
            padding: '12px 14px',
            borderRadius: '8px',
            border: effectiveTargeted ? '1px solid #4F46E5' : '1px solid var(--border-color, #D1D5DB)',
            backgroundColor: effectiveTargeted ? 'rgba(79, 70, 229, 0.06)' : 'transparent',
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: '600',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              marginBottom: '8px',
            }}
          >
            <input
              type="checkbox"
              checked={targetWeakOnly}
              disabled={isGenerating}
              onChange={(e) => setTargetWeakOnly(e.target.checked)}
            />
            <span>Focus on Weak Topics Only ({noteWeakTopicEntries.length})</span>
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {noteWeakTopicEntries.map((entry) => (
              <span
                key={entry.topic}
                style={{
                  fontSize: '0.8rem',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(220, 38, 38, 0.1)',
                  color: '#B91C1C',
                  fontWeight: '500',
                }}
              >
                {entry.topic}
                {typeof entry.accuracy === 'number' ? ` (${entry.accuracy}%)` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Single dynamic status line */}
      {statusMessage && (
        <div className="quiz-status-feed" role="status" aria-live="polite">
          <p className={isErrorStatus ? 'status-fail' : 'status-step'}>
            {statusMessage}
          </p>
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Number of Questions (1 - 20):</label>
        <input
          type="number"
          min={1}
          max={20}
          value={numQuestions}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            setNumQuestions(Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(20, parsed)));
          }}
          disabled={isGenerating}
          className="form-control"
        />
      </div>

      <div className="form-group">
        <label className="form-label">Question Type</label>
        <select
          value={questionType}
          onChange={(e) => setQuestionType(e.target.value)}
          disabled={isGenerating}
          className="form-control"
        >
          <option value="multiple-choice">Multiple Choice</option>
          <option value="true-false">True / False</option>
          <option value="mixed">Mixed Types</option>
        </select>
      </div>

      <button
        onClick={handleGenerate}
        disabled={isGenerating || isLoadingNotes || hasNoNotes}
        className="btn-primary"
      >
        {isGenerating
          ? 'Processing Notes with AI...'
          : effectiveTargeted
            ? `Generate ${numQuestions} Targeted Question${numQuestions > 1 ? 's' : ''}`
            : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
      </button>

      <p style={{ marginTop: '12px', fontSize: '0.85rem', opacity: 0.75, textAlign: 'center' }}>
        Disclaimer: Questions are AI-generated based on the given notes. The AI may get it wrong.
      </p>
    </div>
  );
}
