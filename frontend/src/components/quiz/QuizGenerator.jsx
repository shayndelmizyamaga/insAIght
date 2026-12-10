import { useEffect, useState } from 'react';
import { generateQuizFromNotes } from './quizService';
import './quizGenerator.css';

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * UI component allowing students to choose any saved note and trigger AI quiz generation.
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

  // Available notes fetched from the backend so the user can choose any note
  const [availableNotes, setAvailableNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState(noteId ?? '');
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);

  // Single active status message
  const [statusMessage, setStatusMessage] = useState('');
  const [isErrorStatus, setIsErrorStatus] = useState(false);

  // Fetch all owned notes + materials on mount so deleted/stale noteIds are never used
  useEffect(() => {
    let isMounted = true;

    async function loadNotesAndMaterials() {
      setIsLoadingNotes(true);
      try {
        const [notesRes, materialsRes] = await Promise.all([
          fetch('/note/api/getAllNotes', { credentials: 'include' }),
          fetch('/material/api/getAllMaterials', { credentials: 'include' }),
        ]);

        const notesData = notesRes.ok ? await notesRes.json() : [];
        const materialsData = materialsRes.ok ? await materialsRes.json() : [];

        // Map materialId -> material title so each note displays its lesson title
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

        // Keep passed noteId ONLY if it still exists in the database; otherwise pick the first available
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
        // Fallback if network fails while loading dropdown: keep passed noteId if present
        setSelectedNoteId(noteId ? String(noteId) : '');
      } finally {
        if (isMounted) setIsLoadingNotes(false);
      }
    }

    loadNotesAndMaterials();
    return () => {
      isMounted = false;
    };
  }, [noteId]);

  // Resolve the currently chosen note object from the dropdown (or fallback to prop)
  const activeNote = availableNotes.find(
    (n) => String(n.noteId) === String(selectedNoteId)
  );

  const handleGenerate = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setIsErrorStatus(false);
    setStatusMessage('Connecting to quiz generator...');

    let hasFallbackStatus = false;

    try {
      // Build notes text from the selected dropdown item, or fallback to passed finalizedNotes prop
      const notes = activeNote
        ? [activeNote.summary, ...activeNote.keyPoints].filter(Boolean).join('\n')
        : typeof finalizedNotes === 'string'
          ? finalizedNotes
          : [
              finalizedNotes?.summary,
              ...(finalizedNotes?.keyPoints || []),
            ].filter(Boolean).join('\n');

      const resolvedNoteId = activeNote ? Number(activeNote.noteId) : null;
      const resolvedTitle = activeNote?.title || finalizedNotes?.title || 'Generated Quiz';

      const questions = await generateQuizFromNotes(
        {
          noteId: resolvedNoteId,
          title: resolvedTitle,
          notes,
          numQuestions,
          questionType,
        },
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
      setStatusMessage(message);
      await delay(5000);
      setIsGenerating(false);
    }
  };

  const hasNoNotes = !isLoadingNotes && availableNotes.length === 0 && !finalizedNotes;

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
          : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
      </button>

      <p style={{ marginTop: '12px', fontSize: '0.85rem', opacity: 0.75, textAlign: 'center' }}>
        Questions are AI-generated based on the given notes. The AI may get it wrong.
      </p>
    </div>
  );
}