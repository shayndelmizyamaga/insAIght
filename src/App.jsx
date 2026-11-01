import { useState } from "react";
import LessonInput from "./components/lesson/LessonInput";

function App() {
  const [submittedLesson, setSubmittedLesson] = useState("");

  const handleLessonSubmit = (lessonText) => {
    setSubmittedLesson(lessonText);
  };

  return (
    <div>
      <LessonInput onSubmitLesson={handleLessonSubmit} />

      {submittedLesson && (
        <section>
          <h3>Submitted Lesson (C2 Preview)</h3>
          <p>{submittedLesson}</p>
        </section>
      )}
    </div>
  );
}

export default App;
