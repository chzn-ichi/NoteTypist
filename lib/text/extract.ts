export type Extracted = { text: string; note?: string };

export const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_PDF_PAGES = 100;

// An error with a message that is safe to show to the user
export class ExtractError extends Error {}

export async function extractFromFile(file: File): Promise<Extracted> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) return extractPdf(file);
  if (name.endsWith(".docx")) return extractDocx(file);
  if (name.endsWith(".txt") || name.endsWith(".md")) return extractPlain(file);
  if (name.endsWith(".doc")) {
    throw new ExtractError("Old .doc files are not supported. Save it as .docx or PDF and try again.");
  }
  throw new ExtractError("This file type is not supported. Use a PDF, Word (.docx), or text (.txt) file.");
}

function requireText(text: string): string {
  const cleaned = text.trim();
  if (cleaned.length < 100) {
    throw new ExtractError(
      "We could not find readable text in this file. If it is a scan or photos of pages, it has no real text yet. Support for scans may come later."
    );
  }
  return cleaned;
}

async function extractPlain(file: File): Promise<Extracted> {
  return { text: requireText(await file.text()) };
}

async function extractDocx(file: File): Promise<Extracted> {
  const mod = await import("mammoth");
  const mammoth = mod.default ?? mod;

  try {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return {
      text: requireText(result.value),
      note: "Pictures and tables in the document are skipped.",
    };
  } catch (e) {
    if (e instanceof ExtractError) throw e;
    throw new ExtractError("Could not read this Word file. It may be damaged.");
  }
}

async function extractPdf(file: File): Promise<Extracted> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const pdf = await loadingTask.promise.catch((e: unknown) => {
    if ((e as { name?: string }).name === "PasswordException") {
      throw new ExtractError("This PDF is password protected. Remove the password and try again.");
    }
    throw new ExtractError("Could not read this PDF. It may be damaged.");
  });

  const pagesToRead = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const pages: string[] = [];

  for (let p = 1; p <= pagesToRead; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    // Rebuild the lines of the page, and add a blank line where the gap between lines is big
    const lines: { text: string; y: number; h: number }[] = [];
    let line = "";
    let y = 0;
    let h = 0;

    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str;
      y = item.transform[5];
      h = Math.max(h, item.height);
      if (item.hasEOL) {
        lines.push({ text: line, y, h });
        line = "";
        h = 0;
      }
    }
    if (line) lines.push({ text: line, y, h });

    let out = "";
    lines.forEach((l, i) => {
      if (i > 0 && lines[i - 1].y - l.y > l.h * 1.8) out += "\n";
      out += l.text + "\n";
    });
    pages.push(out);
    page.cleanup();
  }

    await loadingTask.destroy();

  const notes = ["Pictures and tables in the document are skipped."];
  if (pdf.numPages > MAX_PDF_PAGES) {
    notes.unshift(`Only the first ${MAX_PDF_PAGES} of ${pdf.numPages} pages were read.`);
  }

  return { text: requireText(pages.join("\n")), note: notes.join(" ") };
}