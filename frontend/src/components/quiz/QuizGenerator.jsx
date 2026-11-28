import React, { useEffect, useRef, useState } from 'react';
import { generateQuizFromNotes } from './quizService';
import './quizGenerator.css';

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  // Cancels any pending AI generation request if the user navigates away
  useEffect(() => () => abortRef.current?.abort(), []);

  const handleGenerate = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');

    try {
      const questions = await generateQuizFromNotes(
        finalizedNotes,
        numQuestions,
        controller.signal,
        { userId, noteId, questionType }
      );
      onQuizGenerated(questions);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to generate quiz from notes.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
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

      {error && <div className="error-banner">{error}</div>}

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

      <button onClick={handleGenerate} disabled={loading} className="btn-primary">
        {loading ? 'Processing Notes with AI...' : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
      </button>
    </div>
  );
}

// import React, { useState } from 'react';
// import { generateQuizFromNotes } from './quizService';
// import './quizGenerator.css';

// export default function QuizGenerator({ finalizedNotes, onQuizGenerated, onBack }) {
//   const [numQuestions, setNumQuestions] = useState(5);
//   const [questionType, setQuestionType] = useState('multiple-choice');
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   const handleGenerate = async () => {
//     setLoading(true);
//     setError('');

//     const controller = new AbortController();

//     try {
//       const questions = await generateQuizFromNotes(finalizedNotes, numQuestions, controller.signal);
//       onQuizGenerated(questions);
//     } catch (err) {
//       if (err.message !== 'Generation aborted') {
//         setError(err.message || 'Failed to generate quiz from notes.');
//       }
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="quiz-card">
//       <div className="quiz-card-header">
//         <h2>Generate Quiz from Notes</h2>
//         {onBack && (
//           <button onClick={onBack} className="btn-secondary">
//             Back to Notes
//           </button>
//         )}
//       </div>

//       <div className="source-preview">
//         <strong>Source Material: </strong> 
//         {finalizedNotes 
//           ? (typeof finalizedNotes === 'string' ? finalizedNotes.slice(0, 100) : 'Finalized lesson notes ready.') 
//           : 'Using current lesson summary.'}
//       </div>

//       {error && <div className="error-banner">{error}</div>}

//       <div className="form-group">
//         <label className="form-label">Number of Questions (1 - 10):</label>
//         <input 
//           type="number" 
//           min={1} 
//           max={10} 
//           value={numQuestions} 
//           onChange={(e) => setNumQuestions(Math.max(1, Math.min(10, Number(e.target.value))))} 
//           className="form-control"
//         />
//       </div>

//       <div className="form-group">
//         <label className="form-label">Question Type</label>
//         <select 
//           value={questionType} 
//           onChange={(e) => setQuestionType(e.target.value)} 
//           className="form-control"
//         >
//           <option value="multiple-choice">Multiple Choice</option>
//           <option value="true-false">True / False</option>
//           <option value="mixed">Mixed Types</option>
//         </select>
//       </div>

//       <button onClick={handleGenerate} disabled={loading} className="btn-primary">
//         {loading ? 'Processing Notes with AI...' : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
//       </button>
//     </div>
//   );
// }