import { useState } from 'react';
import ScoreSummary from '../components/results/ScoreSummary';
import WeakTopics from '../components/results/WeakTopics';
import AnswerReview from '../components/results/AnswerReview';
import { identifyWeakTopics } from '../utils/weakTopics';
import {
  gradeQuiz,
  formatAttemptResult,
} from '../utils/scoring';
import {
  exportQuizPDF,
  exportQuizTXT,
} from '../utils/quizExport';
import './ResultsPage.css';

// Temporary preview data.
const sampleQuestions = [
  {
    id: 1,
    topic: 'Variables',
    question: 'Which keyword declares a block-scoped variable?',
    options: ['var', 'let', 'print'],
    correctAnswer: 1,
  },
  {
    id: 2,
    topic: 'Functions',
    question: 'Which keyword declares a function?',
    options: ['function', 'const', 'return'],
    correctAnswer: 0,
  },
  {
    id: 3,
    topic: 'Variables',
    question: 'Which keyword declares a constant?',
    options: ['let', 'const', 'var'],
    correctAnswer: 1,
  },
];

const sampleAnswers = {
  1: 1,
  2: 2,
  3: 2,
};

export default function ResultsPage({
  questions = sampleQuestions,
  answers = sampleAnswers,
  attemptResult = null,
  onRetakeWeak,
  onGenerateTargetedQuiz,
  onNewLesson,
  isTargetedRetake = false,
  lessonTitle = '',
}) {
  const [exportError, setExportError] = useState('');
  

  // J5: Use persisted backend results when available.
  // Temporary quizzes retain local grading.
  const {
    results: review,
    total,
    correctCount: correct,
    percentage,
  } = attemptResult
    ? formatAttemptResult(questions, attemptResult)
    : gradeQuiz(questions, answers);

  // Identify topics with incorrect answers.
  const weakTopics = identifyWeakTopics(review);

  const isPreview =
    !attemptResult &&
    questions === sampleQuestions &&
    answers === sampleAnswers;

  // J9: Quiz export.
  const canExport = !isPreview && questions.length > 0;

  const quizTitle = isTargetedRetake
    ? `${lessonTitle || 'Practice Quiz'} - Weak Topic Practice`
    : lessonTitle || 'Practice Quiz';

  function handleExport(format) {
    if (!canExport) return;

    setExportError('');

    try {
      if (format === 'pdf') {
        exportQuizPDF(review, quizTitle);
      } else if (format === 'txt') {
        exportQuizTXT(review, quizTitle);
      }
    } catch (error) {
      console.error('J9 - Quiz export failed:', error);

      setExportError(
        'Unable to export the quiz. Please try again.'
      );
    }
  }

  return (
    <main className="results-page">

      {/* Results header */}
      <header className="results-header">
        <span className="results-eyebrow">
          {isTargetedRetake
            ? 'Targeted Practice'
            : 'Quiz Completed'}
        </span>

        <h1>
          {isTargetedRetake
            ? 'Weak Topic Practice Results'
            : 'Quiz Results'}
        </h1>

        {lessonTitle && (
          <p className="results-lesson-title">
            {lessonTitle}
          </p>
        )}

        <p>
          Review your score and see which topics need more practice.
        </p>

        {isPreview && (
          <p className="sample-label">
            Sample data — layout preview only
          </p>
        )}
      </header>

      {/* Score summary and weak topics */}
      <div className="results-overview">
        <ScoreSummary
          correct={correct}
          total={total}
          percentage={percentage}
        />

        <WeakTopics topics={weakTopics} />
      </div>

      {/* Answer review */}
      <AnswerReview items={review} />

      {/* J9: Quiz export section */}
      {!isPreview && (
        <section className="results-section quiz-export-section">
          <h2>Export Quiz</h2>

          <p>
            Download your quiz with an answer key for offline study.
          </p>

          <div className="quiz-export-actions">
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={!canExport}
            >
              Export PDF
            </button>

            <button
              type="button"
              onClick={() => handleExport('txt')}
              disabled={!canExport}
            >
              Export TXT
            </button>
          </div>

          {exportError && (
            <p className="quiz-export-error" role="alert">
              {exportError}
            </p>
          )}
        </section>
      )}

      {/* Results page actions */}
      <div className="results-actions">
        <button
          type="button"
          onClick={() => onRetakeWeak?.(weakTopics)}
          disabled={!onRetakeWeak || weakTopics.length === 0}
        >
          Practice Weak Topics
        </button>

        {onGenerateTargetedQuiz && (
          <button
            type="button"
            onClick={() => onGenerateTargetedQuiz(weakTopics)}
            disabled={weakTopics.length === 0}
          >
            Generate New Weak-Topic Quiz
          </button>
        )}

        <button
          type="button"
          onClick={() => onNewLesson?.()}
          disabled={!onNewLesson}
        >
          New Lesson
        </button>
      </div>
    </main>
  );
}