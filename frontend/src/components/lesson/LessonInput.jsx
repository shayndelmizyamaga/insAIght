
import { useEffect, useRef, useState } from "react";
import "./lesson.css";
import { apiFetch } from "../../utils/api";

const MAX_IMPORT_BYTES = 10_000_000;
const IMPORT_EXTENSION = /\.(txt|pdf)$/i;

function formatImportSize(bytes) {
  if (bytes < 1_000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

async function readPdfText(file, signal) {
  const [pdfjs, { default: workerUrl }, buffer] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    file.arrayBuffer(),
  ]);
  signal.throwIfAborted();

  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const cancel = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener("abort", cancel, { once: true });

  try {
    const pdf = await task.promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(pageNumber);
      const { items } = await page.getTextContent();
      const pageText = items
        .map((item) => item.str === undefined ? "" : item.str + (item.hasEOL ? "\n" : ""))
        .join("")
        .trim();
      if (pageText) pages.push(pageText);
    }
    return pages.join("\n\n");
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!signal.aborted) await task.destroy();
  }
}

function LessonInput({ onSubmitLesson, initialDraft }) {
  const [title, setTitle] = useState(initialDraft?.title || "");
  const [content, setContent] = useState(initialDraft?.content || "");
  const importDialog = useRef(null);
  const importButton = useRef(null);
  const browseButton = useRef(null);
  const fileInput = useRef(null);
  const importRequest = useRef(null);
  const dragDepth = useRef(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [importSuccess, setImportSuccess] = useState("");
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

  useEffect(() => () => {
    importRequest.current?.abort();
  }, []);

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

  const openImportDialog = () => {
    importDialog.current.showModal();
    browseButton.current.focus();
  };

  const closeImportDialog = () => {
    importRequest.current?.abort();
    importRequest.current = null;
    dragDepth.current = 0;
    setSelectedFile(null);
    setIsDraggingFile(false);
    setIsImporting(false);
    setImportError("");
    importDialog.current.close();
    importButton.current.focus();
  };

  const selectImportFile = (files) => {
    if (!files.length || importRequest.current) return;

    const [file] = files;
    let message = "";
    if (files.length > 1) {
      message = "Choose one file at a time.";
    } else if (!IMPORT_EXTENSION.test(file.name)) {
      message = "Choose a .TXT or .PDF file.";
    } else if (file.size > MAX_IMPORT_BYTES) {
      message = "This file is larger than 10 MB. Choose a smaller file.";
    } else if (file.size === 0) {
      message = "This file is empty. Choose a file that contains lesson text.";
    }

    setSelectedFile(message ? null : file);
    setImportError(message);
  };

  const handleImportFile = async () => {
    if (!selectedFile || importRequest.current) return;

    const controller = new AbortController();
    const { signal } = controller;
    importRequest.current = controller;
    setIsImporting(true);
    setImportError("");
    setImportSuccess("");

    const isPdf = /\.pdf$/i.test(selectedFile.name);
    try {
      const text = isPdf
        ? await readPdfText(selectedFile, signal)
        : await selectedFile.text();
      if (signal.aborted) return;

      if (!text.trim()) {
        setImportError(isPdf
          ? "This PDF has no extractable text. Scanned and image-only PDFs are unsupported."
          : "This TXT file contains no lesson text.");
        return;
      }

      const suggestedTitle = selectedFile.name.replace(IMPORT_EXTENSION, "").trim();
      if (
        ((suggestedTitle && title) || content) &&
        !window.confirm("Replace the existing lesson fields with this file’s title and text?")
      ) {
        return;
      }

      if (suggestedTitle) setTitle(suggestedTitle);
      setContent(text);
      setError("");
      setImportSuccess("File imported. Review the lesson title and content before submitting.");
      closeImportDialog();
    } catch (error) {
      if (signal.aborted) return;
      if (error.name === "PasswordException") {
        setImportError("This PDF is password-protected. Choose an unlocked copy.");
      } else {
        setImportError(`Could not read this ${isPdf ? "PDF" : "TXT"} file. Try another file.`);
      }
    } finally {
      if (importRequest.current === controller) {
        importRequest.current = null;
        setIsImporting(false);
      }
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
              <div className="lesson-content-header">
                <label htmlFor="lesson-content">
                  Lesson Content
                </label>
                <button
                  ref={importButton}
                  type="button"
                  className="lesson-import-button"
                  aria-haspopup="dialog"
                  onClick={openImportDialog}
                >
                  Import Files
                </button>
              </div>

              <div className="lesson-import-status" role="status">{importSuccess}</div>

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

        <dialog
          ref={importDialog}
          className="lesson-import-dialog"
          aria-labelledby="lesson-import-title"
          aria-describedby="lesson-import-description"
          onCancel={(event) => {
            event.preventDefault();
            closeImportDialog();
          }}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes("Files")) event.preventDefault();
          }}
          onDrop={(event) => {
            if (event.dataTransfer.files.length) event.preventDefault();
          }}
        >
          <div className="lesson-import-header">
            <h2 id="lesson-import-title">Import lesson files</h2>
            <button
              type="button"
              className="lesson-import-close"
              aria-label="Close import dialog"
              onClick={closeImportDialog}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <p id="lesson-import-description" className="lesson-import-description">
            Fill in your lesson from a text file or a PDF with selectable text.
          </p>

          <div
            className={`lesson-import-dropzone${isDraggingFile ? " is-dragging" : ""}`}
            onDragEnter={(event) => {
              if (isImporting || !event.dataTransfer.types.includes("Files")) return;
              dragDepth.current += 1;
              setIsDraggingFile(true);
            }}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes("Files")) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = isImporting ? "none" : "copy";
            }}
            onDragLeave={() => {
              dragDepth.current = Math.max(0, dragDepth.current - 1);
              if (!dragDepth.current) setIsDraggingFile(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              dragDepth.current = 0;
              setIsDraggingFile(false);
              selectImportFile(event.dataTransfer.files);
            }}
          >
            <svg className="lesson-import-icon" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V3m-5 5 5-5 5 5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
            </svg>
            <p>Drag and drop your file here</p>
            <input
              ref={fileInput}
              type="file"
              accept=".txt,.pdf"
              hidden
              disabled={isImporting}
              onChange={(event) => {
                selectImportFile(event.currentTarget.files);
                event.currentTarget.value = "";
              }}
            />
            <button
              ref={browseButton}
              type="button"
              className="lesson-import-button"
              onClick={() => fileInput.current.click()}
              disabled={isImporting}
              aria-describedby="lesson-import-formats"
            >
              Browse Files
            </button>
            <small id="lesson-import-formats">.TXT and .PDF · Maximum 10 MB</small>
          </div>

          <div className="lesson-import-selection" role="status">
            {selectedFile && (
              <div className="lesson-import-file">
                <span>{selectedFile.name}</span>
                <span>{formatImportSize(selectedFile.size)}</span>
              </div>
            )}
            {isImporting && <p className="lesson-import-status">Extracting lesson text…</p>}
          </div>
          {importError && (
            <p className="lesson-error lesson-import-error" role="alert">{importError}</p>
          )}

          <div className="lesson-import-actions">
            <button type="button" className="lesson-import-button" onClick={closeImportDialog}>
              Cancel
            </button>
            <button
              type="button"
              className="lesson-import-button lesson-import-primary"
              onClick={handleImportFile}
              disabled={!selectedFile}
              aria-disabled={isImporting || !selectedFile}
            >
              Import File
            </button>
          </div>
        </dialog>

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
