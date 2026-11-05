import { useEffect, useState } from "react";

import LessonInput from "./components/lesson/LessonInput";
import LessonSummary from "./components/lesson/LessonSummary";
import EditableNotes from "./components/lesson/EditableNotes";
import Login from "./components/auth/Login";
import Registration from "./components/auth/Registration";

import QuizGenerator from "./components/quiz/QuizGenerator";
import QuizAnswering from "./components/quiz/QuizAnswering";
import QuizResults from "./components/quiz/QuizResults";
import ResultsPage from "./pages/ResultsPage";

import { getLessonSummary } from "./components/lesson/summaryService";

function App() {
  const [page, setPage] = useState("login");
  const [lesson, setLesson] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState(0);
  const [finalizedNotes, setFinalizedNotes] = useState(null);
  const displayedResult = finalizedNotes || result;

  // Quiz Engine State
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});

  // C1: Receive submitted lesson
  const handleLessonSubmit = (submittedLesson) => {
    setLesson(submittedLesson);
    setResult(null);
    setFinalizedNotes(null);
    setError("");
    setLoading(true);
    setPage("summary");
    setRequestId((previous) => previous + 1);
  };

  // C2: Generate demo summary
  useEffect(() => {
    if (!lesson || requestId === 0) {
      return;
   }

    const controller = new AbortController();

    getLessonSummary(lesson, controller.signal)
      .then((output) => {
        if (controller.signal.aborted) return;

        setResult(output);
        setError("");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        setResult(null);
        setError(
          err.message || "Something went wrong."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [lesson, requestId]);

  // C2: Retry summary generation
  const handleRetry = () => {
    setResult(null);
    setFinalizedNotes(null);
    setError("");
    setLoading(true);
    setRequestId((previous) => previous + 1);
  };

  // Return to C1
  const handleBackToInput = () => {
    setPage("input");
    setLoading(false);
    setError("");
  };

  // Open C3
  const handleEditNotes = () => {
    if (result) {
      setPage("edit");
    }
  };

  // Return to C2
  const handleBackToSummary = () => {
    setPage("summary");
  };

  // C3: Finalize notes
  const handleFinalizeNotes = (notes) => {
    setFinalizedNotes(notes);
    console.log("Finalized notes:", notes);
    setPage("quiz-gen"); // Transition directly to Quiz Generator
  };

  // K1 / K4: Quiz Generated Callback
  const handleQuizGenerated = (questions) => {
    setQuizQuestions(questions);
    setPage("quiz-answer");
  };

  // K2 / K3: Quiz Submitted Callback
  const handleQuizSubmitted = (answers) => {
    setUserAnswers(answers);
    setPage("quiz-results");
  };

  // K: Restart Quiz
  const handleRetakeQuiz = () => {
    setUserAnswers({});
    setPage("quiz-gen");
  };

  return (
  
    <>
      {/* Temporary navigation for testing */}
      <div style={{ padding: "12px" }}>
        <button
          type="button"
          onClick={() => setPage("input")}
        >
          Lesson Page
        </button>

        <button
          type="button"
          onClick={() => setPage("results")}
        >
          Results Page
        </button>

        <button
          type="button"
          onClick={() => setPage("quiz-gen")}
        >
          Quiz Page
        </button>
      </div>

      {page === "results" && <ResultsPage />}

      {page === "input" && (
        <LessonInput
          onSubmitLesson={handleLessonSubmit}
        />
      )}

      {page === "login" && <Login onNavigate={setPage} />}

      {page === "register" && <Registration onNavigate={setPage} />}

      {page === "summary" && (
        <LessonSummary
          result={displayedResult}
          loading={loading}
          error={error}
          onBack={handleBackToInput}
          onRetry={handleRetry}
          onEdit={handleEditNotes}
        />
      )}

      {page === "edit" && result && (
        <EditableNotes
          initialNotes={displayedResult}
          onBack={handleBackToSummary}
          onFinalize={handleFinalizeNotes}
        />
      )}

       {page === "quiz-gen" && (
         <QuizGenerator
           finalizedNotes={displayedResult}
           onQuizGenerated={handleQuizGenerated}
           onBack={handleBackToSummary}
         />
       )}

       {page === "quiz-answer" && (
         <QuizAnswering
           questions={quizQuestions}
           onSubmitQuiz={handleQuizSubmitted}
         />
       )}

       {page === "quiz-results" && (
         <QuizResults
           questions={quizQuestions}
           userAnswers={userAnswers}
           onRetake={handleRetakeQuiz}
           onBackToNotes={handleBackToSummary}        
          />
        )}
    </>
  );
}

export default App;