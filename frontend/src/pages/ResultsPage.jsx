
import ScoreSummary from '../components/results/ScoreSummary';
import WeakTopics from '../components/results/WeakTopics';
import AnswerReview from '../components/results/AnswerReview';
import { identifyWeakTopics } from '../utils/weakTopics';
import { gradeQuiz } from '../utils/scoring';
import './ResultsPage.css';

// Temporary  preview data.
// lit the  same asnwer format as quiz.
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

// Selected answers are stored as option indices.
const sampleAnswers = {
  1: 1, // Correct: let
  2: 2, // Incorrect: return
  3: 2, // Incorrect: var
};

export default function ResultsPage({
  questions = sampleQuestions,
  answers = sampleAnswers,
  onRetakeWeak,
  onNewLesson,
  isTargetedRetake = false,
}) {
  // J1: Calculate quiz results.
  const {
    results: review,
    total,
    correctCount: correct,
    percentage,
  } = gradeQuiz(questions, answers);

  // J3: Identify topics with incorrect answers.
  const weakTopics = identifyWeakTopics(review);

  // Only show preview label when using mock data.
  const isPreview =
    questions === sampleQuestions &&
    answers === sampleAnswers;

  return (
    <main className="results-page">
      <header>
        <h1>
          {isTargetedRetake
            ? "Weak Topic Practice Results"
            : "Quiz Results"}
        </h1>
        <p>
          Review your score and see which topics need more practice.
        </p>

        {isPreview && (
          <p className="sample-label">
            Sample data — layout preview only
          </p>
        )}
      </header>

      <ScoreSummary
        correct={correct}
        total={total}
        percentage={percentage}
      />

      <WeakTopics topics={weakTopics} />

      <AnswerReview items={review} />

      <div className="results-actions">
        <button
          type="button"
          onClick={() => onRetakeWeak?.(weakTopics)}
          disabled={!onRetakeWeak || weakTopics.length === 0}
        >
          Practice Weak Topics
        </button>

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
