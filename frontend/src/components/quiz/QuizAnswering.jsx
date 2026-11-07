import React, { useState } from 'react';
import './quizAnswering.css';

export default function QuizAnswering({ questions, onSubmitQuiz }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});

  const currentQuestion = questions[currentIndex];

  const handleOptionSelect = (optionIndex) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex
    }));
  };

  return (
    <div className="answering-card">
      <div className="answering-header">
        <span>Question {currentIndex + 1} of {questions.length}</span>
        <span>Topic: {currentQuestion.topic}</span>
      </div>

      <h3 className="question-title">{currentQuestion.question}</h3>

      <div className="options-container">
        {currentQuestion.options.map((option, idx) => {
          const isSelected = selectedAnswers[currentQuestion.id] === idx;
          return (
            <button
              key={idx}
              onClick={() => handleOptionSelect(idx)}
              className={`option-btn ${isSelected ? 'selected' : ''}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      <div className="nav-actions">
        <button 
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))} 
          disabled={currentIndex === 0} 
          className="btn-nav-back"
        >
          Back
        </button>

        {currentIndex === questions.length - 1 ? (
          <button onClick={() => onSubmitQuiz(selectedAnswers)} className="btn-submit">
            Submit Quiz
          </button>
        ) : (
          <button onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))} className="btn-nav-next">
            Next
          </button>
        )}
      </div>
    </div>
  );
}

// import React, { useState } from 'react';

// export default function QuizAnswering({ questions, onSubmitQuiz }) {
//   const [currentIndex, setCurrentIndex] = useState(0);
//   const [selectedAnswers, setSelectedAnswers] = useState({});

//   const currentQuestion = questions[currentIndex];

//   const handleOptionSelect = (optionIndex) => {
//     setSelectedAnswers((prev) => ({
//       ...prev,
//       [currentQuestion.id]: optionIndex
//     }));
//   };

//   return (
//     <div style={{ padding: '24px', border: '1px solid #E5E7EB', borderRadius: '12px', maxWidth: '520px', margin: '20px auto', backgroundColor: '#FFFFFF', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
//       <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', color: '#6B7280', fontSize: '14px' }}>
//         <span>Question {currentIndex + 1} of {questions.length}</span>
//         <span>Topic: {currentQuestion.topic}</span>
//       </div>

//       <h3 style={{ marginBottom: '20px', color: '#111827', fontSize: '18px' }}>{currentQuestion.question}</h3>

//       <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
//         {currentQuestion.options.map((option, idx) => {
//           const isSelected = selectedAnswers[currentQuestion.id] === idx;
//           return (
//             <button
//               key={idx}
//               onClick={() => handleOptionSelect(idx)}
//               style={{
//                 padding: '12px 16px',
//                 textAlign: 'left',
//                 border: isSelected ? '2px solid #4F46E5' : '1px solid #E5E7EB',
//                 backgroundColor: isSelected ? '#EEF2FF' : '#FFFFFF',
//                 borderRadius: '8px',
//                 cursor: 'pointer',
//                 fontWeight: isSelected ? '600' : '400',
//                 color: isSelected ? '#4338CA' : '#374151'
//               }}
//             >
//               {option}
//             </button>
//           );
//         })}
//       </div>

//       <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//         <button 
//           onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))} 
//           disabled={currentIndex === 0} 
//           style={{ padding: '10px 18px', borderRadius: '6px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', cursor: currentIndex === 0 ? 'not-allowed' : 'pointer' }}
//         >
//           Back
//         </button>

//         {currentIndex === questions.length - 1 ? (
//           <button 
//             onClick={() => onSubmitQuiz(selectedAnswers)} 
//             style={{ padding: '10px 18px', backgroundColor: '#10B981', color: '#FFFFFF', fontWeight: '600', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
//           >
//             Submit Quiz
//           </button>
//         ) : (
//           <button 
//             onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))} 
//             style={{ padding: '10px 18px', backgroundColor: '#4F46E5', color: '#FFFFFF', fontWeight: '600', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
//           >
//             Next
//           </button>
//         )}
//       </div>
//     </div>
//   );
// }