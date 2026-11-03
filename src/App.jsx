import { useEffect, useState } from "react";
import LessonInput from "./components/lesson/LessonInput";
import LessonSummary from "./components/lesson/LessonSummary";
import { getLessonSummary } from "./components/lesson/summaryService";

function App() {
  const [page, setPage] = useState("input");
  const [lesson, setLesson] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState(0);

  const handleLessonSubmit = (submittedLesson) => {
    setLesson(submittedLesson);
    setResult(null);
    setError("");
    setLoading(true);
    setPage("summary");
    setRequestId((previous) => previous + 1);
  };

  useEffect(() => {
    if (page !== "summary" || !lesson || requestId === 0) {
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
  }, [page, lesson, requestId]);

  const handleRetry = () => {
    setResult(null);
    setError("");
    setLoading(true);
    setRequestId((previous) => previous + 1);
  };

  const handleBack = () => {
    setPage("input");
    setLoading(false);
    setError("");
  };

  return (
    <>
      {page === "input" && (
        <LessonInput
          onSubmitLesson={handleLessonSubmit}
        />
      )}

      {page === "summary" && (
        <LessonSummary
          result={result}
          loading={loading}
          error={error}
          onBack={handleBack}
          onRetry={handleRetry}
        />
      )}
    </>
  );
}

export default App;
