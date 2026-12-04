export const LESSON_IMPORT_ACCEPT = ".txt,.pdf";

const MAX_IMPORT_BYTES = 10_000_000;
const IMPORT_EXTENSION = /\.(txt|pdf)$/i;

export function getLessonImportError(files) {
  const [file] = files;
  if (files.length > 1) return "Choose one file at a time.";
  if (!IMPORT_EXTENSION.test(file.name)) return "Choose a .TXT or .PDF file.";
  if (file.size > MAX_IMPORT_BYTES) return "This file is larger than 10 MB. Choose a smaller file.";
  if (file.size === 0) return "This file is empty. Choose a file that contains lesson text.";
  return "";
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

export async function readLessonFile(file, signal) {
  const isPdf = /\.pdf$/i.test(file.name);
  let content;
  try {
    content = isPdf ? await readPdfText(file, signal) : await file.text();
  } catch (error) {
    signal.throwIfAborted();
    const message = error.name === "PasswordException"
      ? "This PDF is password-protected. Choose an unlocked copy."
      : `Could not read this ${isPdf ? "PDF" : "TXT"} file. Try another file.`;
    throw new Error(message, { cause: error });
  }

  signal.throwIfAborted();
  if (!content.trim()) {
    throw new Error(isPdf
      ? "This PDF has no extractable text. Scanned and image-only PDFs are unsupported."
      : "This TXT file contains no lesson text.");
  }

  return { title: file.name.replace(IMPORT_EXTENSION, "").trim(), content };
}
