import React, { useState } from 'react';

export default function QuizGenerator({ finalizedNotes, onQuizGenerated }) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionType, setQuestionType] = useState('multiple-choice');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    setIsGenerating(true);

    setTimeout(() => {
      const generatedQuestions = [
        {
          id: 1,
          question: "What is the primary goal of insAIght?",
          options: [
            "A) Provide social networking for students",
            "B) Help students organize study notes and generate quizzes",
            "C) Automate school attendance",
            "D) Sell digital textbooks"
          ],
          correctAnswer: 1,
          topic: "Project Overview"
        },
        {
          id: 2,
          question: "Which feature pinpoints areas needing further review?",
          options: [
            "A) Audio transcription",
            "B) Weak topic analysis",
            "C) Document exporter",
            "D) Peer messaging"
          ],
          correctAnswer: 1,
          topic: "Core Features"
        },
        {
          id: 3,
          question: "Generated study notes can be manually edited before quiz creation.",
          options: ["True", "False"],
          correctAnswer: 0,
          topic: "Notes Workflow"
        }
      ];

      setIsGenerating(false);
      onQuizGenerated(generatedQuestions);
    }, 1000);
  };

  return (
    <div style={{ padding: '24px', border: '1px solid #E5E7EB', borderRadius: '12px', maxWidth: '500px', margin: '20px auto', backgroundColor: '#FFFFFF', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
      <h2 style={{ marginTop: 0, color: '#111827' }}>Generate Quiz from Notes</h2>
      
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Question Count</label>
        <select value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #D1D5DB' }}>
          <option value={3}>3 Questions</option>
          <option value={5}>5 Questions</option>
          <option value={10}>10 Questions</option>
        </select>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Question Type</label>
        <select value={questionType} onChange={(e) => setQuestionType(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #D1D5DB' }}>
          <option value="multiple-choice">Multiple Choice</option>
          <option value="true-false">True / False</option>
          <option value="mixed">Mixed Types</option>
        </select>
      </div>

      <button 
        onClick={handleGenerate} 
        disabled={isGenerating}
        style={{ width: '100%', padding: '12px', backgroundColor: '#4F46E5', color: '#FFFFFF', fontWeight: '600', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
      >
        {isGenerating ? 'Generating Quiz with AI...' : 'Generate Quiz'}
      </button>
    </div>
  );
}