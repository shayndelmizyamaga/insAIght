import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../../utils/api";
import { getLessonImportError, LESSON_IMPORT_ACCEPT, readLessonFile } from "../../utils/lessonImport";
import { dailyInsights } from "./dailyInsights";
import "./Dashboard.css";

const displayDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long", month: "long", day: "numeric",
});
const openedDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric",
});

function QuickUpload({ onUseMaterial }) {
  const input = useRef(null);
  const importRequest = useRef(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => {
    importRequest.current?.abort();
  }, []);

  function selectFile(files) {
    if (!files.length || importRequest.current) return;
    const message = getLessonImportError(files);
    setFile(message ? null : files[0]);
    setError(message);
  }

  async function proceed() {
    if (!file || importRequest.current) return;

    const controller = new AbortController();
    const { signal } = controller;
    importRequest.current = controller;
    setReading(true);
    setDragging(false);
    setError("");
    try {
      const draft = await readLessonFile(file, signal);
      if (!signal.aborted) onUseMaterial(draft);
    } catch (error) {
      if (!signal.aborted) setError(error.message);
    } finally {
      importRequest.current = null;
      if (!signal.aborted) setReading(false);
    }
  }

  return (
    <section className="dashboard-upload">
      <h2>Quick Upload</h2>
      <p>Turn your study materials into notes.</p>
      <div
        className={`dashboard-dropzone${dragging ? " is-dragging" : ""}`}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = reading ? "none" : "copy";
          setDragging(!reading);
        }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFile(event.dataTransfer.files);
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V3m-5 5 5-5 5 5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
        </svg>
        <p>Drag and drop your files here</p>
        <span>or</span>
        <input
          ref={input}
          type="file"
          accept={LESSON_IMPORT_ACCEPT}
          hidden
          disabled={reading}
          onChange={(event) => {
            selectFile(event.target.files);
            event.target.value = "";
          }}
        />
        <button className="dashboard-button" type="button" disabled={reading} onClick={() => input.current.click()}>
          {file ? "Replace File" : "Browse Files"}
        </button>
        <small>Supports PDF and TXT (up to 10 MB)</small>
      </div>
      {file && (
        <div className="dashboard-file">
          <p role="status"><strong>{file.name}</strong><br />
            {file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toLocaleString("en-US", { maximumFractionDigits: 1 })} KB`}
          </p>
          <button className="dashboard-remove" type="button" disabled={reading} onClick={() => {
            setFile(null);
            setError("");
          }}>Remove</button>
          <button className="dashboard-button" type="button" disabled={reading} onClick={proceed}>
            {reading ? "Reading file…" : "Proceed"}
          </button>
        </div>
      )}
      {error && <p className="dashboard-file-error" role="alert">{error}</p>}
    </section>
  );
}

function LearningProgress({ history }) {
  const latest = history.at(-1);
  const scores = history.slice(-12).map((attempt) => attempt.percentage);
  const points = scores.map((score, index) => ({
    x: scores.length === 1 ? 288 : 5 + index * 283 / (scores.length - 1),
    y: 85 - score * 0.78,
  }));
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");
  const last = points.at(-1);

  return (
    <section className="dashboard-learning">
      <h2>Learning Progress</h2>
      {latest ? (
        <>
          <div className="dashboard-latest">
            <strong>{latest.percentage}%</strong>
            <p>Latest quiz score</p>
          </div>
          <svg className="dashboard-chart" viewBox="0 0 294 95" role="img" aria-label={`Quiz scores in order: ${scores.map((score) => `${score}%`).join(", ")}`}>
            <path className="dashboard-chart-grid" d="M5 20H288 M5 42H288 M5 63H288 M5 85H288" />
            {points.length > 1 && (
              <>
                <polygon className="dashboard-chart-area" points={`${points[0].x},85 ${line} ${last.x},85`} />
                <polyline className="dashboard-chart-line" points={line} />
              </>
            )}
            <circle className="dashboard-chart-dot" cx={last.x} cy={last.y} r="4.5" />
          </svg>
        </>
      ) : <p className="dashboard-empty">Finish a quiz to see your score and track your progress here.</p>}
    </section>
  );
}

function Dashboard({ user, theme, openedNotes, quizHistory, weakTopicData, onStartStudying, onOpenNote, onUseMaterial }) {
  const userId = user?.userId;
  const [noteData, setNoteData] = useState(null);
  const dashboardRef = useRef(null);
  const glowRef = useRef(null);

  useEffect(() => {
    if (theme !== "dark") return;

    const dashboard = dashboardRef.current;
    const glow = glowRef.current;
    const pointerPreference = window.matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)"
    );
    let frame = 0;
    let clientX;
    let clientY;

    function hideGlow() {
      window.cancelAnimationFrame(frame);
      frame = 0;
      glow.style.removeProperty("--dashboard-glow-visible");
    }

    function moveGlow(event) {
      if (event.pointerType === "touch") {
        hideGlow();
        return;
      }

      clientX = event.clientX;
      clientY = event.clientY;
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const { left, top } = dashboard.getBoundingClientRect();
        glow.style.setProperty("--dashboard-glow-x", `${clientX - left}px`);
        glow.style.setProperty("--dashboard-glow-y", `${clientY - top}px`);
        glow.style.setProperty("--dashboard-glow-visible", "1");
      });
    }

    function disconnect() {
      dashboard.removeEventListener("pointermove", moveGlow);
      dashboard.removeEventListener("pointerleave", hideGlow);
      dashboard.removeEventListener("pointercancel", hideGlow);
      hideGlow();
    }

    function syncPointerPreference() {
      disconnect();
      if (pointerPreference.matches) {
        dashboard.addEventListener("pointermove", moveGlow, { passive: true });
        dashboard.addEventListener("pointerleave", hideGlow);
        dashboard.addEventListener("pointercancel", hideGlow);
      }
    }

    syncPointerPreference();
    pointerPreference.addEventListener("change", syncPointerPreference);

    return () => {
      pointerPreference.removeEventListener("change", syncPointerPreference);
      disconnect();
    };
  }, [theme]);

  useEffect(() => {
    if (userId == null) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };

    async function loadNotes() {
      try {
        const [notesResponse, materialsResponse] = await Promise.all([
          apiFetch("/note/api/getAllNotes", options),
          apiFetch("/material/api/getAllMaterials", options),
        ]);
        if (!notesResponse.ok || !materialsResponse.ok) throw new Error("Unable to load notes.");

        const [notes, materials] = await Promise.all([
          notesResponse.json(), materialsResponse.json(),
        ]);
        const ownedMaterials = new Map(materials
          .filter((material) => material.userId === userId)
          .map((material) => [material.materialId, material]));
        const saved = notes
          .filter((note) => ownedMaterials.has(note.materialId))
          .map((note) => ({ note, material: ownedMaterials.get(note.materialId) }));
        if (!controller.signal.aborted) setNoteData({ saved });
      } catch {
        if (!controller.signal.aborted) setNoteData({ error: true });
      }
    }

    loadNotes();
    return () => controller.abort();
  }, [userId]);

  const notes = noteData?.saved ?? [];
  const shelf = [...notes].sort((first, second) => {
    const opened = (openedNotes[second.note.noteId] ?? 0) - (openedNotes[first.note.noteId] ?? 0);
    return opened || (Date.parse(second.note.createdAt) || 0) - (Date.parse(first.note.createdAt) || 0)
      || second.note.noteId - first.note.noteId;
  }).slice(0, 5);
  const nextNote = shelf[0];
  const noteStatus = userId == null ? "Sign in to see your saved notes."
    : !noteData ? "Loading your notes…"
    : noteData.error ? "Unable to load saved notes."
    : "Save a note to start filling your bookshelf.";
  const lastOpened = nextNote && openedNotes[nextNote.note.noteId];

  // J7: Rank persistent unresolved topics by historical accuracy.
  const focusAreas = (weakTopicData?.weakTopics ?? [])
    .map((item) => ({
      noteId: item.noteId,
      topic: item.topic,
      percentage: item.accuracy,
      lessonTitle: notes.find(({ note }) => note.noteId === item.noteId)?.material.title
        || `Lesson ${item.noteId}`,
    }))
    .sort((first, second) => first.percentage - second.percentage)
    .slice(0, 3);
  const average = quizHistory.length
    ? Math.round(quizHistory.reduce((sum, attempt) => sum + attempt.percentage, 0) / quizHistory.length)
    : null;

const [today, setToday] = useState(() => new Date());

useEffect(() => {
  const interval = setInterval(() => {
    setToday(new Date());
  }, 60 * 1000);

  return () => clearInterval(interval);
}, []);

const day = Math.floor(
  Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  ) / 86400000
);

const todaysInsight = dailyInsights[day % dailyInsights.length];

  return (
    <main className="dashboard" ref={dashboardRef}>
      {theme === "dark" && <div className="dashboard-ambient" ref={glowRef} aria-hidden="true" />}
      <div className="dashboard-welcome">
        <div>
          <h1>Welcome, {user?.name || user?.firstName || user?.username || "User"}!</h1>
          <p>Let’s take a look at your notes today.</p>
        </div>
        <time dateTime={`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`}>
          {displayDate.format(today)}
        </time>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-continue" aria-label="Continue Studying">
          <span className="dashboard-book-cover" aria-hidden="true" />
          <div className="dashboard-continue-copy">
            <h2>{nextNote?.material.title || "Continue Studying"}</h2>
            <p>{nextNote
              ? (lastOpened ? `Last opened ${openedDate.format(lastOpened)}` : "Most recently saved note")
              : noteStatus}</p>
          </div>
          <button className="dashboard-button" type="button" onClick={() => (
            nextNote ? onOpenNote(nextNote.note, nextNote.material) : onStartStudying()
          )}>
            {nextNote ? "Continue Studying" : "Start Studying"} →
          </button>
        </section>

        <section className="dashboard-shelf">
          <h2>Recently studied</h2>
          <p>On your bookshelf</p>
          <div className="dashboard-shelf-recess">
            {shelf.length ? (
              <ol className="dashboard-book-stack" aria-label="Notes on your bookshelf">
                {shelf.map(({ note, material }, index) => (
                  <li key={note.noteId}>
                    <button type="button" className="dashboard-book" title={material.title} onClick={() => onOpenNote(note, material)}>
                      <span className="dashboard-book-title">{material.title}</span>
                      <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : <p className="dashboard-shelf-empty">{noteStatus}</p>}
          </div>
          {shelf.some(({ note }) => !openedNotes[note.noteId]) && (
            <small>Includes recently saved notes.</small>
          )}
        </section>

        <section className="dashboard-overview">
          <h2>Overview</h2>
          <dl className="dashboard-stats">
            <div><dt>Notes</dt><dd>{noteData?.saved ? notes.length : "—"}</dd></div>
            <div><dt>Quizzes</dt><dd>{quizHistory.length}</dd></div>
            <div><dt>Avg. Score</dt><dd>{average === null ? "—" : `${average}%`}</dd></div>
          </dl>
          <p>Your overall study activity{quizHistory.length > 0 && " · All completed attempts"}</p>
        </section>

        <section className="dashboard-focus">
          <h2>Your Focus Areas</h2>
          <p>Topics that need more practice · Historical accuracy</p>
          {weakTopicData && !weakTopicData.error && (
            <>
              {Number.isFinite(weakTopicData.totalIdentifiedTopics) &&
               Number.isFinite(weakTopicData.totalResolvedTopics) &&
               Number.isFinite(weakTopicData.resolutionRate) ? (
                <div className="dashboard-resolution">
                  <dl className="dashboard-resolution-stats">
                    <div><dt>Identified</dt><dd>{weakTopicData.totalIdentifiedTopics}</dd></div>
                    <div><dt>Resolved</dt><dd>{weakTopicData.totalResolvedTopics}</dd></div>
                    <div><dt>Remaining</dt><dd>{weakTopicData.totalWeakTopics}</dd></div>
                  </dl>
                  {weakTopicData.totalIdentifiedTopics > 0 ? (
                    <>
                      <div className="dashboard-resolution-label">
                        <span>Weak-topic resolution</span>
                        <strong>{weakTopicData.resolutionRate}%</strong>
                      </div>
                      <progress value={weakTopicData.resolutionRate} max="100" aria-label="Weak-topic resolution rate" />
                    </>
                  ) : <p>No weak topics identified yet.</p>}
                </div>
              ) : <p>{weakTopicData.totalWeakTopics} unresolved topics across your lessons</p>}
            </>
          )}
          {focusAreas.length > 0 ? (
            <ul className="dashboard-focus-list">
              {focusAreas.map(({ noteId, topic, percentage, lessonTitle }) => (
                <li key={`${noteId}-${topic}`}>
                  <div><span>{topic}</span><span>{percentage}%</span></div>
                  <small>{lessonTitle}</small>
                  <progress value={percentage} max="100" aria-label={`${topic} historical accuracy`} />
                </li>
              ))}
            </ul>
          ) : <p className="dashboard-empty">{!weakTopicData
            ? "Loading your weak topics…"
            : weakTopicData.error
              ? "Unable to load weak topics."
              : quizHistory.length
                ? "No unresolved weak topics."
                : "Take a quiz to find topics worth reviewing."}</p>}
        </section>

        <LearningProgress history={quizHistory} />
        <QuickUpload onUseMaterial={onUseMaterial} />

        <section className="dashboard-insight">
          <h2>Today’s insAIght</h2>
          <blockquote>
            <strong>“{todaysInsight.quote}”</strong>
            <p>— {todaysInsight.author}</p>
          </blockquote>
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
