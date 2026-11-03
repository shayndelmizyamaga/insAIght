import ScoreSummary from '../components/results/ScoreSummary';
import WeakTopics from '../components/results/WeakTopics';
import AnswerReview from '../components/results/AnswerReview';
import './ResultsPage.css';

// Temporary preview data. Replace rani with submitted quiz data during integration.
const sampleQuestions = [
  { id: 1, topic: 'Variables', question: 'Which keyword declares a block-scoped variable?', options: ['var', 'let', 'print'], correctAnswer: 'let' },
  { id: 2, topic: 'Functions', question: 'Which keyword declares a function?', options: ['function', 'const', 'return'], correctAnswer: 'function' },
  { id: 3, topic: 'Variables', question: 'Which keyword declares a constant?', options: ['let', 'const', 'var'], correctAnswer: 'const' },
];
const sampleAnswers = { 1: 'let', 2: 'return', 3: 'var' };

export default function ResultsPage({
  questions = sampleQuestions,
  answers = sampleAnswers,
  onRetakeWeak,
  onNewLesson,
}) {
  const review = questions.map((question) => {
    const selectedAnswer = answers[question.id] ?? null;
    return { ...question, selectedAnswer, isCorrect: selectedAnswer === question.correctAnswer };
  });
  const total = review.length;
  const correct = review.filter((item) => item.isCorrect).length;
  const percentage = total ? Math.round((correct / total) * 100) : 0;
  const weakTopics = [...new Set(review.filter((item) => !item.isCorrect).map((item) => item.topic))];

  return (
    <main className="results-page">
      <header>
        <h1>Quiz Results</h1>
        <p>Review your score and see which topics need more practice.</p>
        <p className="sample-label">Sample data — layout preview only</p>
      </header>

      <ScoreSummary correct={correct} total={total} percentage={percentage} />
      <WeakTopics topics={weakTopics} />
      <AnswerReview items={review} />

      <div className="results-actions">
        <button type="button" onClick={() => onRetakeWeak?.(weakTopics)} disabled={!onRetakeWeak || weakTopics.length === 0}>
          Practice Weak Topics
        </button>
        <button type="button" onClick={() => onNewLesson?.()} disabled={!onNewLesson}>
          New Lesson
        </button>
      </div>
    </main>
  );
}
