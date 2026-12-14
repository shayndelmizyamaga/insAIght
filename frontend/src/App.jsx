import { useEffect, useLayoutEffect, useState } from "react";

import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation
} from "react-router";

// Account Components
import Login from "./components/account/Login";
import Registration from "./components/account/Registration";
import EditProfile from "./components/account/EditProfile";
import ForgotPassword from "./components/account/ForgotPassword";
import ResetPassword from "./components/account/ResetPassword";

// Layout Components
import ProtectedRoute from "./components/layout/ProtectedRoute";
import StudyLayout from "./components/layout/StudyLayout";

// Dashboard Component
import Dashboard from "./components/dashboard/Dashboard";

// Lesson and Notes Components
import LessonInput from "./components/lesson/LessonInput";
import LessonSummary from "./components/lesson/LessonSummary";
import EditableNotes from "./components/lesson/EditableNotes";
import MyNotes from "./components/lesson/MyNotes";

// Quiz Components
import QuizGenerator from "./components/quiz/QuizGenerator";
import QuizAnswering from "./components/quiz/QuizAnswering";

// Pages
import ResultsPage from "./pages/ResultsPage";
import NotFoundPage from "./pages/NotFoundPage";

// Services
import { getLessonSummary } from "./components/lesson/summaryService";
import { getWeakTopics } from "./components/quiz/weakTopicService";
import { 
  resolveQuizId, 
  submitAttempt, 
  getQuizHistory 
} from "./components/quiz/attemptService";

// Utilities
import { formatQuizHistory } from "./utils/scoring";
import { apiFetch } from "./utils/api";

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const [theme, setTheme] = useState(() => window.localStorage.getItem("insAIght-theme") || "light");
  
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("insAIght-theme", theme);
  }, [theme]);
  
// Restore existing user session
  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const response = await apiFetch("/api/auth/session");

        if (response.ok) {
          const user = await response.json();

          if (!cancelled) {
            setCurrentUser(user);
          }
        }
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        if (!cancelled) {
          setIsCheckingSession(false);
        }
      }
    }

    void checkSession();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const expireSession = () => {
      setCurrentUser(null);
      void navigate("/login", { replace: true });
      setLesson(null); setResult(null); setFinalizedNotes(null);
      setOpenedNotes({}); setQuizHistory([]); setWeakTopicData(null); setQuizQuestions([]); setActiveQuizId(null); setParentAttemptId(null); setAttemptResult(null); setUserAnswers({}); setHasCompletedQuiz(false);
      setSelectedNoteId(null); setSelectedMaterialId(null); setLessonDraft(null);
      setLoading(false); setError(""); setRequestId(0); setSummaryOrigin("input");
      setIsTargetedRetake(false);
    };
    window.addEventListener("insaight:session-expired", expireSession);
    return () => window.removeEventListener("insaight:session-expired", expireSession);
  }, [navigate]);

  // Navigate between authentication pages
  const handleAuthNavigate = (destination) => {
    void navigate(destination);
  };

  const [lesson, setLesson] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState(0);
  const [finalizedNotes, setFinalizedNotes] = useState(null);
  const [summaryOrigin, setSummaryOrigin] = useState("input");
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState(null);
  const [openedNotes, setOpenedNotes] = useState({});
  const [quizHistory, setQuizHistory] = useState([]);
  const historyUserId = currentUser?.userId;
  // J7: Refresh persistent weaknesses on login and after saved attempts.
  const [weakTopicData, setWeakTopicData] = useState(null);
  const [weakTopicRevision, setWeakTopicRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (historyUserId == null) return;
    getWeakTopics(historyUserId)
      .then((data) => {
        if (!cancelled) setWeakTopicData({ ...data, userId: historyUserId });
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("J7 - Weak topic retrieval failed:", err);
          setWeakTopicData({ userId: historyUserId, error: true });
        }
      });
    return () => { cancelled = true; };
  }, [historyUserId, weakTopicRevision]);

  useEffect(() => {
    let cancelled = false;
    if (historyUserId == null) return;

    async function loadQuizHistory() {
      try {
        const attempts = await getQuizHistory(historyUserId);
        if (!cancelled) {
          setQuizHistory(formatQuizHistory(attempts));
          console.log("J5 - Quiz history loaded:", attempts);
        }
      } catch (err) {
        if (!cancelled) console.error("J5 - History retrieval failed:", err);
      }
    }

    void loadQuizHistory();
    return () => { cancelled = true; };
  }, [historyUserId]);

  const [lessonDraft, setLessonDraft] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const displayedResult = finalizedNotes || result;
  
  const handleLogin = (user) => {
    setQuizHistory([]);
    setCurrentUser(user);

    const from = location.state?.from;

    if (
      from?.pathname === "/study" ||
      from?.pathname?.startsWith("/study/")
    ) {
      void navigate(
        from.pathname + from.search + from.hash,
        { replace: true }
      );
    } else {
      void navigate("/study", { replace: true });
    }
  };

  const handleLogout = async () => {
    try {
        const response = await apiFetch("/api/auth/logout", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error(`Logout failed (HTTP ${response.status})`);
        }
    } catch (err) {
        console.error("Logout error:", err);
        alert("Unable to log out. Please try again.");
        return;
    }

    // Clear logged-in user
    setCurrentUser(null);

    // Clear lesson and summary
    setLesson(null);
    setResult(null);
    setFinalizedNotes(null);

    // Clear loading and errors
    setLoading(false);
    setError("");
    setRequestId(0);

    // Reset notes selection
    setSummaryOrigin("input");
    setSelectedNoteId(null);
    setSelectedMaterialId(null);
    setOpenedNotes({});
    setQuizHistory([]);
    setWeakTopicData(null);
    setLessonDraft(null);

    // Clear quiz data
    setQuizQuestions([]);
    setActiveQuizId(null);
    setParentAttemptId(null);
    setAttemptResult(null);
    setUserAnswers({});
    setHasCompletedQuiz(false);
    setIsTargetedRetake(false);
    setTargetedWeakTopics([]);

    // Redirect to Login
    void navigate("/login", { replace: true });
  };

  
  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});
  const [activeQuizId, setActiveQuizId] = useState(null);
  const [parentAttemptId, setParentAttemptId] = useState(null);
  const [isSubmittingAttempt, setIsSubmittingAttempt] = useState(false);
  const [attemptResult, setAttemptResult] = useState(null);
  const [hasCompletedQuiz, setHasCompletedQuiz] = useState(false);

  // J4 / K9: Track targeted weak-topic retakes and AI targeted generation
  const [isTargetedRetake, setIsTargetedRetake] = useState(false);
  const [targetedWeakTopics, setTargetedWeakTopics] = useState([]);

  // Listen for an expired session after all state has been declared.
  useEffect(() => {
    const expireSession = () => {
      setCurrentUser(null);
      setPage("login");
      setLesson(null);
      setResult(null);
      setFinalizedNotes(null);
      setOpenedNotes({});
      setQuizHistory([]);
      setWeakTopicData(null);
      setQuizQuestions([]);
      setActiveQuizId(null);
      setParentAttemptId(null);
      setAttemptResult(null);
      setUserAnswers({});
      setSelectedNoteId(null);
      setSelectedMaterialId(null);
      setLessonDraft(null);
      setLoading(false);
      setError("");
      setRequestId(0);
      setSummaryOrigin("input");
      setIsTargetedRetake(false);
    };

    window.addEventListener("insaight:session-expired", expireSession);
    return () => window.removeEventListener("insaight:session-expired", expireSession);
  }, []);

  // C1: Receive submitted lesson
  const handleLessonSubmit = (submittedLesson) => {
    setLessonDraft(null);
    setLesson(submittedLesson);
    setResult(null);
    setFinalizedNotes(null);
    setSummaryOrigin("input");
    setQuizQuestions([]);
    setActiveQuizId(null); setParentAttemptId(null);
    setAttemptResult(null);
    setUserAnswers({});
    setHasCompletedQuiz(false);
    setIsTargetedRetake(false);
    setTargetedWeakTopics([]);
    setError("");
    setLoading(true);
    void navigate("/study/notes/summary");
    setRequestId((previous) => previous + 1);
    setSelectedNoteId(null);
    setSelectedMaterialId(submittedLesson.materialId);
  };

  // C2: Generate lesson summary
  useLayoutEffect(() => {
    if (location.pathname !== "/study/notes/summary" || summaryOrigin !== "input" || !loading || !lesson || requestId === 0) {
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
  }, [location.pathname, summaryOrigin, loading, lesson, requestId]);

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
    void navigate("/study/lesson");
    setLoading(false);
    setError("");
  };

  // Open editable notes
  const handleEditNotes = () => {
    if (result) {
      setResult(displayedResult);
      setFinalizedNotes(null);
      void navigate("/study/lesson/edit");
    }
  };

  const handleGenerateQuiz = () => {
    setTargetedWeakTopics([]);
    if (finalizedNotes) {
      void navigate("/study/quiz");
    }
  };

  // Return to lesson summary
  const handleBackToSummary = () => {
    void navigate("/study/notes/summary");
  };

  
  const handleOpenNote = (note, material) => {
    const keyPoints = note.keyPoints || "";

    if (currentUser?.userId != null && material?.userId === currentUser.userId) {
      const openedAt = Date.now();
      setOpenedNotes((previous) => ({ ...previous, [note.noteId]: openedAt }));
    }

    const noteResult = {
      title: material?.title || "Untitled Lesson",
      summary: note.summary,
      keyPoints: keyPoints
        .split(/\r?\n/)
        .map((point) => point.trim())
        .filter(Boolean),
      isDemo: false,
    };

    setResult(noteResult);
    setFinalizedNotes(note.isFinalized || note.finalized ? noteResult : null);
    setError("");
    setLoading(false);
    setSummaryOrigin("notes");
    void navigate("/study/notes/summary");
    setSelectedNoteId(note.noteId);
    setSelectedMaterialId(note.materialId);
  };

  const handleNoteDeleted = (noteId) => {
    setOpenedNotes((previous) => {
      const updated = { ...previous };
      delete updated[noteId];
      return updated;
    });

    if (selectedNoteId === noteId) {
      setSelectedNoteId(null);
      setSelectedMaterialId(null);
      setLesson(null);
      setResult(null);
      setFinalizedNotes(null);
      setLoading(false);
      setError("");
      setRequestId(0);
      setSummaryOrigin("input");
    }
  };

  // C3: Save or finalize notes
  const handleSaveNotes = async (notes, action = "quiz") => {
    if (!selectedMaterialId) {
      console.error("No Material ID found.");
      return false;
    }

    try {
      const isExistingNote = selectedNoteId !== null;

      const noteData = {
        summary: notes.summary,
        keyPoints: notes.keyPoints.join("\n"),
        isFinalized: action !== "save",
      };

      if (!isExistingNote) noteData.materialId = selectedMaterialId;

      const url = isExistingNote
        ? `/note/api/putNote?id=${selectedNoteId}`
        : "/note/api/postNewNote";

      const response = await apiFetch(url, {
        method: isExistingNote ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(noteData),
      });

      if (!response.ok) {
        throw new Error("Failed to save notes.");
      }

      const savedNote = await response.json();
      console.log("Saved note:", savedNote);

      setSelectedNoteId(savedNote.noteId);

      if (action === "save") {
        setFinalizedNotes(null);
        void navigate("/study/notes");
      } else {
        setResult(notes);
        setFinalizedNotes(notes);
        void navigate("/study/notes/summary");
      }

      return true;

    } catch (err) {
      console.error("Note saving error:", err);
      return false;
    }
  };


  // K1 / K9 / J5: Quiz generated
  const handleQuizGenerated = async (questions, meta = {}) => {
    setActiveQuizId(null); setParentAttemptId(null);
    setAttemptResult(null);

    try {
      const quizId = await resolveQuizId(
        meta.noteId ?? selectedNoteId,
        questions
      );

      setActiveQuizId(quizId);
      console.log("J5 - Resolved quiz ID:", quizId);
    } catch (err) {
      console.warn("J5 - Quiz ID resolution failed:", err.message);
    }

    setQuizQuestions(questions);
    setUserAnswers({});
    setHasCompletedQuiz(false);
    setIsTargetedRetake(Boolean(meta.isTargeted));
    setTargetedWeakTopics([]);
    void navigate("/study/quiz/answer");
  };

  // K2 / J1 / J2 / J3: Quiz submitted
  const handleQuizSubmitted = async (answers) => {
    console.log("J5 - Submission triggered:", { activeQuizId, answers, isSubmittingAttempt });
    if (isSubmittingAttempt) return;
    setIsSubmittingAttempt(true);
    setAttemptResult(null);

    try {
      if (activeQuizId !== null) {
        const savedAttempt = await submitAttempt(activeQuizId, quizQuestions, answers, parentAttemptId);
        setAttemptResult(savedAttempt);
        setWeakTopicRevision((previous) => previous + 1);
        console.log("J5 - Attempt saved:", savedAttempt);

        try {
          const attempts = await getQuizHistory(currentUser.userId);
          setQuizHistory(formatQuizHistory(attempts));
        } catch (err) {
          console.error("J5 - History refresh failed:", err);
          // Preserve the newly saved attempt even if history retrieval fails.
          setQuizHistory((previous) => [
            ...previous.filter((item) => item.attemptId !== savedAttempt.attemptId),
            ...formatQuizHistory([savedAttempt]),
          ]);
        }
      } else {
        console.warn("J5 - Quiz ID unavailable. Attempt will not be persisted.");
      }

      setUserAnswers(answers);
      setHasCompletedQuiz(true);
      void navigate("/study/quiz/results", { replace: true });
    } catch (err) {
      console.error("J5 - Attempt submission failed:", err);
      alert("Failed to save quiz attempt. Please try again.");
    } finally {
      setIsSubmittingAttempt(false);
    }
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

    if (activeQuizId !== null && !attemptResult?.attemptId) {
      alert("The previous saved attempt is unavailable. Please start a new quiz.");
      return;
    }

    setParentAttemptId(attemptResult?.attemptId ?? null);
    setQuizQuestions(targetedQuestions);
    setUserAnswers({});
    setHasCompletedQuiz(false);
    setIsTargetedRetake(true);
    void navigate("/study/quiz/answer");
  };

  // K9: Generate brand-new AI questions focused on weak topics
  const handleGenerateTargetedQuiz = (weakTopics) => {
    if (!weakTopics || weakTopics.length === 0) {
      return;
    }
    setTargetedWeakTopics(weakTopics);
    void navigate("/study/quiz");
  };
  

  // Pages that should not display the Sidebar
  if (isCheckingSession) {
    return <p>Checking session...</p>;
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/"
        element={
          <Navigate
            to={currentUser ? "/study" : "/login"}
            replace
          />
        }
      />

      <Route
        path="/login"
        element={
          currentUser ? (
            <Navigate to="/study" replace />
          ) : (
            <Login
              onNavigate={handleAuthNavigate}
              onLogin={handleLogin}
            />
          )
        }
      />

      <Route
        path="/register"
        element={
          <Registration onNavigate={handleAuthNavigate} />
        }
      />

      <Route
        path="/forgot-password"
        element={
          <ForgotPassword onNavigate={handleAuthNavigate} />
        }
      />

      <Route
        path="/reset-password"
        element={
          <ResetPassword onNavigate={handleAuthNavigate} />
        }
      />

      {/* Protected Routes */}
      <Route
        element={
          <ProtectedRoute
            currentUser={currentUser}
            isCheckingSession={isCheckingSession}
          />
        }
      >
        <Route
          path="/study"
          element={
            <StudyLayout
              currentUser={currentUser}
              onLogout={handleLogout}
              onEditProfile={() => {
                void navigate("/study/profile");
              }}
              theme={theme}
              onToggleTheme={() =>
                setTheme(theme === "light" ? "dark" : "light")
              }
            />
          }
        >
          {/* Dashboard */}
          <Route
            index
            element={
              <Dashboard
                user={currentUser}
                theme={theme}
                openedNotes={openedNotes}
                quizHistory={quizHistory}
                weakTopicData={
                  weakTopicData?.userId === historyUserId
                    ? weakTopicData
                    : null
                }
                onOpenNote={handleOpenNote}
                onStartStudying={() => {
                  void navigate("/study/lesson");
                }}
                onUseMaterial={(draft) => {
                  setLessonDraft(draft);
                  void navigate("/study/lesson");
                }}
              />
            }
          />

          {/* Profile */}
          <Route
            path="profile"
            element={
              <EditProfile
                user={currentUser}
                onProfileLoaded={setCurrentUser}
              />
            }
          />

          {/* My Notes */}
          <Route
            path="notes"
            element={
              <MyNotes 
                onOpenNote={handleOpenNote}
                onNoteDeleted={handleNoteDeleted}
              />
            }
          />

          {/* Lesson Input */}
          <Route
            path="lesson"
            element={
              <LessonInput
                initialDraft={lessonDraft}
                onSubmitLesson={handleLessonSubmit}
              />
            }
          />

          {/* Lesson Summary */}
          <Route
            path="notes/summary"
            element={
              displayedResult || loading || error ? (
                <LessonSummary
                  result={displayedResult}
                  loading={loading}
                  error={error}
                  onBack={
                    summaryOrigin === "notes"
                      ? () => {
                          void navigate("/study/notes");
                        }
                      : handleBackToInput
                  }
                  onRetry={handleRetry}
                  onEdit={handleEditNotes}
                  onGenerateQuiz={handleGenerateQuiz}
                  isFinalizedSaved={Boolean(finalizedNotes)}
                  backLabel={
                    summaryOrigin === "notes"
                      ? "Back to My Notes"
                      : "Back to Lesson"
                  }
                />
              ) : (
                <Navigate to="/study/notes" replace />
              )
            }
          />

          {/* Editable Notes */}
          <Route
            path="lesson/edit"
            element={
              result ? (
                <EditableNotes
                  initialNotes={displayedResult}
                  isExistingNote={selectedNoteId !== null}
                  onBack={handleBackToSummary}
                  onSave={(notes) =>
                    handleSaveNotes(notes, "save")
                  }
                  onFinalize={(notes) =>
                    handleSaveNotes(notes, "quiz")
                  }
                />
              ) : (
                <Navigate to="/study/notes" replace />
              )
            }
          />

          {/* Quiz Generator */}
          <Route
            path="quiz"
            element={
              finalizedNotes ? (
                <QuizGenerator
                  finalizedNotes={displayedResult}
                  noteId={selectedNoteId}
                  weakTopicData={
                    weakTopicData?.userId === historyUserId
                      ? weakTopicData
                      : null
                  }
                  initialTargetedTopics={targetedWeakTopics}
                  onQuizGenerated={handleQuizGenerated}
                  onBack={handleBackToSummary}
                />
              ) : (
                <Navigate to="/study/lesson" replace />
              )
            }
          />

          {/* Quiz Answering */}
          <Route
            path="quiz/answer"
            element={
              quizQuestions.length > 0 && !hasCompletedQuiz ? (
                <QuizAnswering
                  key={
                    isTargetedRetake
                      ? `targeted-retake-${parentAttemptId ?? "local"}`
                      : "normal-quiz"
                  }
                  questions={quizQuestions}
                  isSubmitting={isSubmittingAttempt}
                  onSubmitQuiz={handleQuizSubmitted}
                />
              ) : (
                <Navigate
                  to={hasCompletedQuiz ? "/study/quiz/results" : "/study/quiz"}
                  replace
                />
              )
            }
          />

          {/* Results Page */}
          <Route
            path="quiz/results"
            element={
              quizQuestions.length > 0 && hasCompletedQuiz ? (
                <ResultsPage
                  questions={quizQuestions}
                  answers={userAnswers}
                  attemptResult={attemptResult}
                  onRetakeWeak={handleRetakeQuiz}
                  onGenerateTargetedQuiz={handleGenerateTargetedQuiz}
                  onNewLesson={handleBackToInput}
                  isTargetedRetake={isTargetedRetake}
                  lessonTitle={
                    displayedResult?.title || "Practice Quiz"
                  }
                />
              ) : (
                <Navigate to="/study/quiz" replace />
              )
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      {/* Page Not Found */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;