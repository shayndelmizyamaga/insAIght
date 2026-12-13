
import { useEffect, useState } from "react";
import "./myNotes.css";
import { apiFetch } from "../../utils/api";
import ExportNotesModal from "./ExportNotesModal";

function MyNotes({ onOpenNote, onNoteDeleted }) {
  const [notes, setNotes] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [noteToExport, setNoteToExport] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadNotes = async () => {
      try {
        const [notesResponse, materialsResponse] =
          await Promise.all([
            apiFetch("/note/api/getAllNotes", {
              signal: controller.signal,
            }),
            apiFetch("/material/api/getAllMaterials", {
              signal: controller.signal,
            }),
          ]);

        if (!notesResponse.ok || !materialsResponse.ok) {
          throw new Error("Failed to load saved notes.");
        }

        const [savedNotes, savedMaterials] = await Promise.all([
          notesResponse.json(),
          materialsResponse.json(),
        ]);

        if (!controller.signal.aborted) {
          setNotes(savedNotes);
          setMaterials(savedMaterials);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load notes.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadNotes();

    return () => controller.abort();
  }, []);

  const getMaterial = (materialId) => {
    return materials.find(
      (material) => material.materialId === materialId
    );
  };

  
  const handleDeleteNote = async (noteId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this note? This action cannot be undone."
    );

    if (!confirmed) return;

    setDeletingId(noteId);
    setError("");

    try {
      const response = await apiFetch(
        `/note/api/deleteNote/${noteId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete note.");
      }

      setNotes((previous) =>
        previous.filter((note) => note.noteId !== noteId)
      );

      onNoteDeleted?.(noteId);

    } catch (err) {
      console.error("Delete note error:", err);
      setError("Unable to delete note. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };


  return (
    <div className="my-notes-page">
      <main className="my-notes-main">
        <div className="my-notes-header">
          <h1>My Notes</h1>
          <p>Your saved study materials, all in one place.</p>
        </div>

        {loading && (
          <div className="my-notes-message" role="status">
            Loading your notes...
          </div>
        )}

        {!loading && error && (
          <div className="my-notes-message" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && notes.length === 0 && (
          <div className="my-notes-empty">
            <span className="my-notes-empty-icon">📚</span>
            <h2>No saved notes yet</h2>
            <p>
              Generate and finalize your first study note
              to see it here.
            </p>
          </div>
        )}

        {!loading && !error && notes.length > 0 && (
          <div className="my-notes-grid">
            {notes.map((note) => {
              const material = getMaterial(note.materialId);

              return (
                <article
                  className="my-note-card"
                  key={note.noteId}
                >
                  <div className="my-note-top">
                    <span className="my-note-icon">📖</span>
                    <span className="my-note-type">
                      STUDY NOTE
                    </span>
                  </div>

                  <h2>
                    {material?.title ||
                      `Material ${note.materialId}`}
                  </h2>

                  <p className="my-note-preview">
                    {note.summary || "No summary available."}
                  </p>
                  <div className="my-note-footer">
                    <button
                      type="button"
                      className="my-note-delete"
                      onClick={() => handleDeleteNote(note.noteId)}
                      disabled={deletingId === note.noteId}
                    >
                      {deletingId === note.noteId ? "Deleting..." : "Delete"}
                    </button>

                    {(note.isFinalized || note.finalized) && (
                      <button
                        type="button"
                        className="my-note-export"
                        onClick={() => setNoteToExport({
                          title: material?.title || `Material ${note.materialId}`,
                          summary: note.summary || "",
                          keyPoints: note.keyPoints || "",
                        })}
                        disabled={deletingId === note.noteId}
                      >
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v10m0 0 4-4m-4 4L6 8M3 13v4h14v-4" /></svg>
                        Export
                      </button>
                    )}

                    <button
                      type="button"
                      className="my-note-view"
                      onClick={() => onOpenNote(note, material)}
                      disabled={deletingId === note.noteId}
                    >
                      View Note →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      {noteToExport && <ExportNotesModal note={noteToExport} onClose={() => setNoteToExport(null)} />}
    </div>
  );
}

export default MyNotes;
