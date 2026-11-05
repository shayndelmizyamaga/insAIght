import React from 'react';

export default function QuizResults({ questions, userAnswers, onRetake, onBackToNotes }) {
  let score = 0;
  const weakTopics = new Set();

  questions.forEach((q) => {
    const isCorrect = userAnswers[q.id] === q.correctAnswer;
    if (isCorrect) {
      score += 1;
    } else {
      weakTopics.add(q.topic);
    }
  });

  const percentage = Math.round((score / questions.length) * 100);

  return (
    <div style={{ padding: '24px', border: '1px solid #E5E7EB', borderRadius: '12px', maxWidth: '520px', margin: '20px auto', backgroundColor: '#FFFFFF', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
      <h2 style={{ marginTop: 0, color: '#111827' }}>Quiz Results</h2>
      <div style={{ fontSize: '28px', fontWeight: '700', margin: '16px 0', color: percentage >= 70 ? '#10B981' : '#EF4444' }}>
        Score: {score} / {questions.length} ({percentage}%)
      </div>

      {weakTopics.size > 0 && (
        <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', padding: '14px', borderRadius: '8px', marginBottom: '20px' }}>
          <h4 style={{ color: '#991B1B', margin: '0 0 8px 0' }}>Weak Topics Identified for Review:</h4>
          <ul style={{ margin: 0, paddingLeft: '20px', color: '#991B1B' }}>
            {Array.from(weakTopics).map((topic, idx) => (
              <li key={idx}>{topic}</li>
            ))}
          </ul>
        </div>
      )}

      <h3 style={{ color: '#111827', marginBottom: '12px' }}>Review Answers</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
        {questions.map((q, idx) => {
          const userAns = userAnswers[q.id];
          const isCorrect = userAns === q.correctAnswer;

          return (
            <div key={q.id} style={{ padding: '12px', border: '1px solid #E5E7EB', borderRadius: '6px', backgroundColor: isCorrect ? '#F0FDF4' : '#FEF2F2' }}>
              <p style={{ fontWeight: '600', margin: '0 0 4px 0', color: '#111827' }}>{idx + 1}. {q.question}</p>
              <p style={{ margin: '2px 0', color: '#4B5563', fontSize: '14px' }}>
                Your Answer: {userAns !== undefined ? q.options[userAns] : 'No answer'}
              </p>
              {!isCorrect && (
                <p style={{ margin: '2px 0', color: '#059669', fontSize: '14px', fontWeight: '600' }}>
                  Correct Answer: {q.options[q.correctAnswer]}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button onClick={onRetake} style={{ flex: 1, padding: '12px', backgroundColor: '#4F46E5', color: '#FFFFFF', fontWeight: '600', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          Retake Quiz
        </button>
        {onBackToNotes && (
          <button onClick={onBackToNotes} style={{ flex: 1, padding: '12px', backgroundColor: '#F3F4F6', color: '#374151', fontWeight: '600', border: '1px solid #D1D5DB', borderRadius: '6px', cursor: 'pointer' }}>
            Back to Notes
          </button>
        )}
      </div>
    </div>
  );
}