import React, { useState } from 'react';
import { generateQuizFromNotes } from './quizService';
import './quizGenerator.css';

export default function QuizGenerator({ finalizedNotes, onQuizGenerated, onBack }) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionType, setQuestionType] = useState('multiple-choice');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setError('');

    const controller = new AbortController();

    try {
      const questions = await generateQuizFromNotes(finalizedNotes, numQuestions, controller.signal);
      onQuizGenerated(questions);
    } catch (err) {
      if (err.message !== 'Generation aborted') {
        setError(err.message || 'Failed to generate quiz from notes.');
      }
    } finally {
      setLoading(false);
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
          ? (typeof finalizedNotes === 'string' ? finalizedNotes.slice(0, 100) : 'Finalized lesson notes ready.') 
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
//     <div style={{ padding: '24px', border: '1px solid #E5E7EB', borderRadius: '12px', maxWidth: '520px', margin: '20px auto', backgroundColor: '#FFFFFF', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
//       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
//         <h2 style={{ margin: 0, color: '#111827', fontSize: '20px' }}>Generate Quiz from Notes</h2>
//         {onBack && (
//           <button onClick={onBack} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', cursor: 'pointer' }}>
//             Back to Notes
//           </button>
//         )}
//       </div>

//       <div style={{ padding: '12px', backgroundColor: '#F3F4F6', borderRadius: '8px', marginBottom: '16px', fontSize: '13px', color: '#4B5563' }}>
//         <strong>Source Material: </strong> 
//         {finalizedNotes ? (typeof finalizedNotes === 'string' ? finalizedNotes.slice(0, 100) : 'Finalized lesson notes ready.') : 'Using current lesson summary.'}
//       </div>

//       {error && (
//         <div style={{ padding: '10px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' }}>
//           {error}
//         </div>
//       )}
      
//       <div style={{ marginBottom: '16px' }}>
//         <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>
//           Number of Questions (1 - 10):
//         </label>
//         <input 
//           type="number" 
//           min={1} 
//           max={10} 
//           value={numQuestions} 
//           onChange={(e) => {
//             const val = Math.max(1, Math.min(10, Number(e.target.value)));
//             setNumQuestions(val);
//           }} 
//           style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }}
//         />
//       </div>

//       <div style={{ marginBottom: '20px' }}>
//         <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Question Type</label>
//         <select value={questionType} onChange={(e) => setQuestionType(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #D1D5DB' }}>
//           <option value="multiple-choice">Multiple Choice</option>
//           <option value="true-false">True / False</option>
//           <option value="mixed">Mixed Types</option>
//         </select>
//       </div>

//       <button 
//         onClick={handleGenerate} 
//         disabled={loading}
//         style={{ width: '100%', padding: '12px', backgroundColor: loading ? '#9CA3AF' : '#4F46E5', color: '#FFFFFF', fontWeight: '600', border: 'none', borderRadius: '6px', cursor: loading ? 'not-allowed' : 'pointer' }}
//       >
//         {loading ? 'Processing Notes with AI...' : `Generate ${numQuestions} Question${numQuestions > 1 ? 's' : ''}`}
//       </button>
//     </div>
//   );
// }