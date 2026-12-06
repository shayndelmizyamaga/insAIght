
import { jsPDF } from 'jspdf';

function getFilename(title, extension) {
  const safeTitle = title
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .toLowerCase();

  return `${safeTitle || 'insaight'}_quiz.${extension}`;
}

function getOptionLetter(index) {
  return String.fromCharCode(65 + index);
}

export function buildQuizContent(
  questions,
  title = 'Practice Quiz'
) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('No quiz questions available for export.');
  }

  const lines = [
    'InsAIght',
    title,
    `Total Questions: ${questions.length}`,
    '',
    'QUESTIONS',
    '',
  ];

  questions.forEach((question, index) => {
    lines.push(`${index + 1}. ${question.question}`);

    question.options.forEach((option, optionIndex) => {
      lines.push(
        `   ${getOptionLetter(optionIndex)}. ${option}`
      );
    });

    lines.push('');
  });

  lines.push('ANSWER KEY', '');

  questions.forEach((question, index) => {
    const correctIndex = question.correctAnswer;
    const correctOption = question.options[correctIndex];

    if (
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex >= question.options.length
    ) {
      lines.push(`${index + 1}. Answer unavailable`);
      return;
    }

    lines.push(
      `${index + 1}. ${getOptionLetter(correctIndex)} - ${correctOption}`
    );
  });

  return lines;
}

export function exportQuizTXT(
  questions,
  title = 'Practice Quiz'
) {
  const content = buildQuizContent(questions, title).join('\n');

  const blob = new Blob([content], {
    type: 'text/plain;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = getFilename(title, 'txt');

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportQuizPDF(
  questions,
  title = 'Practice Quiz'
) {
  const content = buildQuizContent(questions, title);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const lineHeight = 6;

  let y = margin;

  function ensureSpace(height) {
    if (y + height > pageHeight - margin - 8) {
      doc.addPage();
      y = margin;
    }
  }

  content.forEach((line, index) => {
    if (line === '') {
      y += 3;
      return;
    }

    if (line === 'ANSWER KEY') {
      doc.addPage();
      y = margin;
    }

    if (index === 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
    } else if (index === 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
    } else if (
      line === 'QUESTIONS' ||
      line === 'ANSWER KEY'
    ) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
    }

    const wrappedLines = doc.splitTextToSize(
      line,
      contentWidth
    );

    wrappedLines.forEach((wrappedLine) => {
      ensureSpace(lineHeight);
      doc.text(wrappedLine, margin, y);
      y += lineHeight;
    });

    if (index === 0 || index === 1) {
      y += 3;
    }
  });

  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    doc.text(
      `Page ${page} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  doc.save(getFilename(title, 'pdf'));
}
