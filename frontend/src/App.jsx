
import { useEffect, useState } from "react";

import Dashboard from "./components/dashboard/Dashboard";
import Sidebar from "./components/layout/Sidebar";
import LessonInput from "./components/lesson/LessonInput";
import LessonSummary from "./components/lesson/LessonSummary";
import EditableNotes from "./components/lesson/EditableNotes";
import Login from "./components/auth/Login";
import Registration from "./components/auth/Registration";
import QuizGenerator from "./components/quiz/QuizGenerator";
import QuizAnswering from "./components/quiz/QuizAnswering";
import ResultsPage from "./pages/ResultsPage";
import { getLessonSummary } from "./components/lesson/summaryService";

function App() {
  const [page, setPage] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("insAIght-theme") || "light");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("insAIght-theme", theme);
  }, [theme]);

  const [lesson, setLesson] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState(0);
  const [finalizedNotes, setFinalizedNotes] = useState(null);

  const displayedResult = finalizedNotes || result;

  const handleLogin = (user) => {
    setCurrentUser(user);
    setPage("dashboard");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setPage("login");
  };

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});

  // J4: Track targeted weak-topic retakes
  const [isTargetedRetake, setIsTargetedRetake] = useState(false);

  // C1: Receive submitted lesson
  const handleLessonSubmit = (submittedLesson) => {
    setLesson(submittedLesson);
    setResult(null);
    setFinalizedNotes(null);
    setQuizQuestions([]);
    setUserAnswers({});
    setIsTargetedRetake(false);
    setError("");
    setLoading(true);
    setPage("summary");
    setRequestId((previous) => previous + 1);
  };

  // C2: Generate lesson summary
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
        setError(err.message || "Something went wrong.");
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

  // Return to lesson input
  const handleBackToInput = () => {
    setPage("input");
    setLoading(false);
    setError("");
  };

  // Open editable notes
  const handleEditNotes = () => {
    if (result) {
      setPage("edit");
    }
  };

  // Return to lesson summary
  const handleBackToSummary = () => {
    setPage("summary");
  };

  // C3: Finalize notes
  const handleFinalizeNotes = (notes) => {
    setFinalizedNotes(notes);
    console.log("Finalized notes:", notes);
    setPage("quiz-gen");
  };

  // K1: Quiz generated
  const handleQuizGenerated = (questions) => {
    setQuizQuestions(questions);
    setUserAnswers({});
    setIsTargetedRetake(false);
    setPage("quiz-answer");
  };

  // K2 / J1 / J2 / J3: Quiz submitted
  const handleQuizSubmitted = (answers) => {
    setUserAnswers(answers);
    setPage("results");
  };

  // J4: Retake questions belonging to weak topics
  const handleRetakeQuiz = (weakTopics) => {
    if (!weakTopics || weakTopics.length === 0) {
      return;
    }

    const targetedQuestions = quizQuestions.filter(
      (question) => weakTopics.includes(question.topic)
    );

    if (targetedQuestions.length === 0) {
      return;
    }

    setQuizQuestions(targetedQuestions);
    setUserAnswers({});
    setIsTargetedRetake(true);
    setPage("quiz-answer");
  };



  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {page !== "login" && page !== "register" && (
        <Sidebar
          page={page}
          user={currentUser}
          onLogout={handleLogout}
          theme={theme}
          onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
          onNavigate={(destination) => {
            if (destination === "summary" && !result && !loading) {
              setPage("input");
              return;
            }

            if (destination === "quiz-gen" && !finalizedNotes) {
              setPage("input");
              return;
            }

            if (
              destination === "results" &&
              (quizQuestions.length === 0 ||
                Object.keys(userAnswers).length === 0)
            ) {
              setPage("input");
              return;
            }

            setPage(destination);
          }}
        />
      )}

      <main style={{ flex: 1, minWidth: 0 }}>
        {page === "dashboard" && <Dashboard user={currentUser} />}


        {/* C1: Lesson Input */}
        {page === "input" && (
          <LessonInput
            onSubmitLesson={handleLessonSubmit}
          />
        )}

        {page === "login" && <Login onNavigate={setPage} onLogin={handleLogin} />}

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

        {/* C3: Editable Notes */}
        {page === "edit" && result && (
          <EditableNotes
            initialNotes={displayedResult}
            onBack={handleBackToSummary}
            onFinalize={handleFinalizeNotes}
          />
        )}

        {/* K1: Quiz Generator */}
        {page === "quiz-gen" && (
          <QuizGenerator
            finalizedNotes={displayedResult}
            onQuizGenerated={handleQuizGenerated}
            onBack={handleBackToSummary}
          />
        )}

        {/* K2: Quiz Answering */}
        {page === "quiz-answer" && (
          <QuizAnswering
            key={isTargetedRetake ? "targeted-retake" : "normal-quiz"}
            questions={quizQuestions}
            onSubmitQuiz={handleQuizSubmitted}
          />
        )}

        {/* J1 / J2 / J3 / J4: Results Page */}
        {page === "results" && (
          <ResultsPage
            questions={quizQuestions}
            answers={userAnswers}
            onRetakeWeak={handleRetakeQuiz}
            onNewLesson={handleBackToInput}
            isTargetedRetake={isTargetedRetake}
          />
        )}
      </main>
    </div>
  );
}

export default App;
