
import { useState } from "react";
import "./lesson.css";

function LessonInput({ onSubmitLesson }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("Please fill in all fields.");
      setSuccess(false);
      return;
    }

    const lesson = {
      title: title.trim(),
      content: content.trim(),
    };

    setError("");
    setSuccess(true);

    // Pass lesson data to C2 through the parent
    if (onSubmitLesson) {
      onSubmitLesson(lesson);
    }
  };

  return (
    <div className="lesson-page">
      <main className="lesson-main">
        <div className="lesson-heading">
          <h1>Add Lesson Material</h1>
          <p>
            Start your study session by adding your
            lesson content.
          </p>
        </div>

        <div className="lesson-editor">
          <form onSubmit={handleSubmit} noValidate>
            <div className="lesson-field">
              <label htmlFor="lesson-title">
                Lesson Title
              </label>

              <input
                id="lesson-title"
                type="text"
                placeholder="e.g. Introduction to Database Systems"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError("");
                  setSuccess(false);
                }}
              />
            </div>

            <div className="lesson-field">
              <label htmlFor="lesson-content">
                Lesson Content
              </label>

              <textarea
                id="lesson-content"
                placeholder="Paste or type your lesson material here..."
                value={content}
                rows={14}
                onChange={(e) => {
                  setContent(e.target.value);
                  setError("");
                  setSuccess(false);
                }}
              />

              <div className="lesson-meta">
                <span>Text input</span>
                <span>{content.length} characters</span>
              </div>
            </div>

            {error && (
              <p className="lesson-error" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="lesson-success" role="status">
                Lesson validated and ready for summary!
              </p>
            )}

            <div className="lesson-actions">
              <button type="submit">
                Submit Lesson →
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default LessonInput;
