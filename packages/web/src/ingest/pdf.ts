/*
 * PDF text extraction via pdfjs-dist (Mozilla's pdf.js).
 *
 * Honesty / verify notes:
 * - pdf.js extracts the text LAYER of a PDF. Scanned/image-only PDFs have no text
 *   layer and will yield little or nothing — OCR is out of scope for v1.
 * - pdf.js does its heavy parsing in its own Web Worker (configured below), so the
 *   main thread is not blocked during extraction.
 * - The worker import path (`pdfjs-dist/build/pdf.worker.min.mjs`) is correct for
 *   pdfjs-dist v4.x. If you bump the major version, re-verify this path and the
 *   `getDocument` / `getTextContent` API against the installed package's docs.
 */
import * as pdfjs from "pdfjs-dist";
// Vite resolves `?url` to the emitted asset URL for the worker bundle.
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export async function parsePdf(file: File): Promise<string> {
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;

  const pages: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // Items are TextItem | TextMarkedContent; only TextItem carries `str`.
    const line = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/[ \t]+/g, " ")
      .trim();
    if (line) pages.push(line);
  }

  await doc.destroy();
  return pages.join("\n\n");
}
