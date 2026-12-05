import { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import notoSansRegularUrl from "../../assets/fonts/NotoSans-Regular.ttf?url";
import notoSansBoldUrl from "../../assets/fonts/NotoSans-Bold.ttf?url";
import "./exportNotesModal.css";

function ExportNotesModal({ note, onClose }) {
  const [format, setFormat] = useState("pdf");
  const [error, setError] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const exportInProgress = useRef(false);

  const handleDone = async () => {
    if (exportInProgress.current) return;
    exportInProgress.current = true;
    setIsExporting(true);
    setError("");
    let objectUrl;
    let anchor;
    let downloadInitiated = false;

    try {
      const title = typeof note?.title === "string" ? note.title : "";
      const filenameBase = title
        .normalize("NFKC")
        .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/[. ]+$/g, "")
        .slice(0, 100);
      const filename = `${filenameBase || "lesson-notes"}.${format}`;
      const keyPoints = Array.isArray(note?.keyPoints)
        ? note.keyPoints
        : typeof note?.keyPoints === "string"
          ? note.keyPoints.split(/\r?\n/)
          : [];
      const content = [
        title || "Untitled Lesson",
        "",
        "Summary",
        note?.summary ?? "",
        "",
        "Key Points",
        ...keyPoints.map((point, index) => `${index + 1}. ${point}`),
        "",
      ].join("\n");

      let blob;
      if (format === "pdf") {
        const [regularResponse, boldResponse] = await Promise.all([
          fetch(notoSansRegularUrl),
          fetch(notoSansBoldUrl),
        ]);
        if (!regularResponse.ok || !boldResponse.ok) throw new Error("Unable to load PDF fonts.");
        const [regularBuffer, boldBuffer] = await Promise.all([
          regularResponse.arrayBuffer(),
          boldResponse.arrayBuffer(),
        ]);
        const toBase64 = (buffer) => {
          const bytes = new Uint8Array(buffer);
          let binary = "";
          const chunkSize = 0x8000;
          for (let offset = 0; offset < bytes.length; offset += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
          }
          return btoa(binary);
        };
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        pdf.addFileToVFS("NotoSans-Regular.ttf", toBase64(regularBuffer));
        pdf.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
        pdf.addFileToVFS("NotoSans-Bold.ttf", toBase64(boldBuffer));
        pdf.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
        pdf.setFont("NotoSans", "normal");
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const margin = 20;
        const usableWidth = pageWidth - margin * 2;
        let y = margin;
        const addPageIfNeeded = (height) => {
          if (y + height > pageHeight - margin) { pdf.addPage(); y = margin; }
        };
        const writeWrapped = (text, { size = 11, color = [45, 55, 50], bold = false, gap = 1.5 } = {}) => {
          pdf.setFont("NotoSans", bold ? "bold" : "normal");
          pdf.setFontSize(size);
          pdf.setTextColor(...color);
          const paragraphs = String(text ?? "").split(/\r\n|\n|\r/);
          const lineHeight = size * 0.45;
          paragraphs.forEach((paragraph, paragraphIndex) => {
            if (paragraph.length === 0) {
              addPageIfNeeded(lineHeight);
              y += lineHeight;
              return;
            }
            const lines = pdf.splitTextToSize(paragraph, usableWidth);
            lines.forEach((line) => {
              addPageIfNeeded(lineHeight + gap);
              pdf.text(line, margin, y);
              y += lineHeight + gap;
            });
            if (paragraphIndex < paragraphs.length - 1) y += gap;
          });
        };
        const title = typeof note?.title === "string" ? note.title : "";
        pdf.setFillColor(255, 255, 255);
        pdf.setProperties({ title: title || "Lesson Notes", subject: "Exported from InsAIght" });
        writeWrapped("InsAIght", { size: 11, color: [41, 125, 82], bold: true, gap: 5 });
        pdf.setDrawColor(41, 125, 82); pdf.setLineWidth(0.7); pdf.line(margin, y, pageWidth - margin, y); y += 9;
        writeWrapped(title || "Untitled Lesson", { size: 22, color: [34, 49, 40], bold: true, gap: 4 });
        y += 5;
        writeWrapped("Summary", { size: 15, color: [41, 125, 82], bold: true, gap: 3 });
        writeWrapped(note?.summary ?? "", { size: 11 });
        y += 7;
        writeWrapped("Key Points", { size: 15, color: [41, 125, 82], bold: true, gap: 3 });
        keyPoints.forEach((point, index) => writeWrapped(`${index + 1}. ${point}`, { size: 11, gap: 2 }));
        const pageCount = pdf.getNumberOfPages();
        for (let page = 1; page <= pageCount; page += 1) {
          pdf.setPage(page); pdf.setFont("NotoSans", "normal"); pdf.setFontSize(8); pdf.setTextColor(125, 135, 129);
          pdf.text("Exported from InsAIght", margin, pageHeight - 10);
          pdf.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 10, { align: "right" });
        }
        blob = pdf.output("blob");
      } else {
        blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      }
      objectUrl = URL.createObjectURL(blob);
      anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      downloadInitiated = true;
      onClose();
    } catch (exportError) {
      console.error(`${format.toUpperCase()} export error:`, exportError);
      setError(format === "pdf"
        ? "Unable to create or download the PDF file. Please try again."
        : "Unable to create or download the TXT file. Please try again.");
    } finally {
      anchor?.remove();
      if (objectUrl) window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
      if (!downloadInitiated) {
        exportInProgress.current = false;
        setIsExporting(false);
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="export-notes-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="export-notes-modal" role="dialog" aria-modal="true" aria-labelledby="export-notes-heading">
        <button className="export-notes-close" type="button" onClick={onClose} aria-label="Close export dialog">×</button>
        <span className="export-notes-eyebrow">STUDY MATERIAL</span>
        <h2 id="export-notes-heading">Export Notes</h2>
        <p className="export-notes-title">{note.title || "Untitled Note"}</p>
        <p className="export-notes-subtitle">Take your study notes with you.</p>

        <div className="export-format-list" role="radiogroup" aria-label="Export format">
          <button type="button" role="radio" aria-checked={format === "pdf"} className={`export-format-option ${format === "pdf" ? "is-selected" : ""}`} onClick={() => setFormat("pdf")}>
            <span className="export-format-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 2h8l5 5v15H6zM14 2v5h5M9 13h7m-7 3h7" /></svg></span>
            <span className="export-format-copy"><strong>PDF Document</strong><small>Ideal for reading and printing.</small></span>
            <span className="export-format-radio" aria-hidden="true" />
          </button>
          <button type="button" role="radio" aria-checked={format === "txt"} className={`export-format-option ${format === "txt" ? "is-selected" : ""}`} onClick={() => setFormat("txt")}>
            <span className="export-format-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 2h8l5 5v15H6zM14 2v5h5M9 12h7m-7 3h7m-7 3h5" /></svg></span>
            <span className="export-format-copy"><strong>TXT Document</strong><small>Simple, editable plain text.</small></span>
            <span className="export-format-radio" aria-hidden="true" />
          </button>
        </div>

        <div className="export-notes-actions">
          <button type="button" className="export-cancel" onClick={onClose}>Cancel</button>
          <button type="button" className="export-download" onClick={handleDone} disabled={isExporting}>{isExporting ? "Downloading..." : "Done"}</button>
        </div>
        {error && <p className="export-notes-error" role="alert">{error}</p>}
      </section>
    </div>
  );
}

export default ExportNotesModal;
