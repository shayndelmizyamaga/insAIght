
import { useEffect, useState } from "react";
import "./lesson.css";
import { apiFetch } from "../../utils/api";

function LessonInput({ onSubmitLesson, initialDraft }) {
  const [title, setTitle] = useState(initialDraft?.title || "");
  const [content, setContent] = useState(initialDraft?.content || "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [materialsError, setMaterialsError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState("");

  // DELETE - New states
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  // READ - Load saved materials from Spring Boot
  useEffect(() => {
    const controller = new AbortController();

    const loadMaterials = async () => {
      try {
        const response = await apiFetch(
          "/material/api/getAllMaterials",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to load materials.");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setMaterials(data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setMaterialsError("Unable to load saved materials.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingMaterials(false);
        }
      }
    };

    loadMaterials();

    return () => controller.abort();
  }, []);

  // Start editing an existing material
  const handleStartEdit = (material) => {
    setEditingId(material.materialId);
    setEditTitle(material.title);
    setEditContent(material.content);
    setEditError("");
  };

  // UPDATE - Save edited material to MySQL
  const handleUpdateMaterial = async (materialId) => {
    if (!editTitle.trim() || !editContent.trim()) {
      setEditError("Please fill in all fields.");
      return;
    }

    setIsUpdating(true);
    setEditError("");

    try {
      const response = await apiFetch(
        `/material/api/putMaterial?id=${materialId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            materialId,
            userId: materials.find(
              (material) => material.materialId === materialId
            )?.userId ?? 0,
            title: editTitle.trim(),
            content: editContent.trim(),
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update material.");
      }

      const updatedMaterial = await response.json();

      setMaterials((previous) =>
        previous.map((material) =>
          material.materialId === materialId
            ? updatedMaterial
            : material
        )
      );

      setEditingId(null);
    } catch (err) {
      console.error("Update material error:", err);
      setEditError("Unable to update material. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  // DELETE - Delete material if it has no associated notes
  const handleDeleteMaterial = async (materialId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this material?"
    );

    if (!confirmed) return;

    setDeletingId(materialId);
    setDeleteError("");

    try {
      const response = await apiFetch(
        `/material/api/deleteMaterial/${materialId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete material.");
      }

      const message = await response.text();

      if (message.includes("Cannot delete")) {
        setDeleteError(message);
        return;
      }

      if (message.includes("does not exist")) {
        setDeleteError(message);
        return;
      }

      if (message.includes("successfully deleted")) {
        setMaterials((previous) =>
          previous.filter(
            (material) => material.materialId !== materialId
          )
        );
      } else {
        setDeleteError("Unexpected response from server.");
      }
    } catch (err) {
      console.error("Delete material error:", err);
      setDeleteError(
        "Unable to delete material. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // CREATE - Submit new lesson material
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    const lesson = {
      userId: 1,
      title: title.trim(),
      content: content.trim(),
    };

    setError("");
    setIsSaving(true);

    try {
      const response = await apiFetch(
        "/material/api/postNewMaterial",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(lesson),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to save the lesson.");
      }

      const savedLesson = await response.json();

      if (onSubmitLesson) {
        onSubmitLesson(savedLesson);
      }
    } catch (err) {
      setError(
        "Unable to save the lesson. Please try again."
      );
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="lesson-page">
      <main className="lesson-main">
        <div className="lesson-heading">
          <h1>Add Lesson Material</h1>
          <p>
            Start your study session by adding your lesson content.
          </p>
        </div>

        {/* CREATE - Lesson input form */}
        <div className="lesson-editor">
          {initialDraft?.message && <p role="status">{initialDraft.message}</p>}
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

            <div className="lesson-actions">
              <button type="submit" disabled={isSaving}>
                {isSaving
                  ? "Saving Lesson..."
                  : "Submit Lesson →"}
              </button>
            </div>
          </form>
        </div>

        {/* READ, UPDATE, DELETE - Saved materials */}
        <div
          className="lesson-editor"
          style={{ marginTop: "28px" }}
        >
          <h2>My Materials</h2>
          <p>Previously submitted lesson materials.</p>

          {deleteError && (
            <p className="lesson-error" role="alert">
              {deleteError}
            </p>
          )}

          {loadingMaterials && (
            <p>Loading materials...</p>
          )}

          {materialsError && (
            <p className="lesson-error" role="alert">
              {materialsError}
            </p>
          )}

          {!loadingMaterials &&
            !materialsError &&
            materials.length === 0 && (
              <p>No saved materials yet.</p>
            )}

          {!loadingMaterials &&
            !materialsError &&
            materials.map((material) => (
              <div
                key={material.materialId}
                style={{
                  padding: "20px 0",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                {editingId === material.materialId ? (
                  <div className="material-edit-form">
                    <label
                      htmlFor={`edit-title-${material.materialId}`}
                    >
                      Lesson Title
                    </label>

                    <input
                      id={`edit-title-${material.materialId}`}
                      className="material-edit-input"
                      type="text"
                      value={editTitle}
                      onChange={(e) =>
                        setEditTitle(e.target.value)
                      }
                      disabled={isUpdating}
                    />

                    <label
                      htmlFor={`edit-content-${material.materialId}`}
                    >
                      Lesson Content
                    </label>

                    <textarea
                      id={`edit-content-${material.materialId}`}
                      className="material-edit-textarea"
                      value={editContent}
                      onChange={(e) =>
                        setEditContent(e.target.value)
                      }
                      rows={5}
                      disabled={isUpdating}
                    />

                    {editError && (
                      <p className="lesson-error" role="alert">
                        {editError}
                      </p>
                    )}

                    <div className="material-edit-actions">
                      <button
                        type="button"
                        className="material-cancel-btn"
                        onClick={() => {
                          setEditingId(null);
                          setEditError("");
                        }}
                        disabled={isUpdating}
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        className="material-save-btn"
                        onClick={() =>
                          handleUpdateMaterial(
                            material.materialId
                          )
                        }
                        disabled={isUpdating}
                      >
                        {isUpdating
                          ? "Saving..."
                          : "Save Changes"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h3>{material.title}</h3>

                    <p>
                      {material.content?.length > 150
                        ? material.content.slice(0, 150) + "..."
                        : material.content}
                    </p>

                    <div className="material-actions">
                      <button
                        type="button"
                        className="material-edit-btn"
                        onClick={() =>
                          handleStartEdit(material)
                        }
                        disabled={
                          deletingId === material.materialId
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="material-delete-btn"
                        onClick={() =>
                          handleDeleteMaterial(
                            material.materialId
                          )
                        }
                        disabled={
                          deletingId === material.materialId
                        }
                      >
                        {deletingId === material.materialId
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
        </div>
      </main>
    </div>
  );
}

export default LessonInput;
