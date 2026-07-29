import { parseTxt } from "./txt.js";

export interface IngestedDocument {
  /** Human-readable title, derived from the file name. */
  title: string;
  /** The full extracted text, ready for the core tokenizer. */
  text: string;
}

const stripExtension = (name: string) => name.replace(/\.[^./\\]+$/, "");

function extensionOf(file: File): string {
  const dot = file.name.lastIndexOf(".");
  return dot === -1 ? "" : file.name.slice(dot + 1).toLowerCase();
}

/**
 * Dispatch a dropped/selected file to the right parser. Throws a user-facing
 * Error for unsupported types — the caller shows the message verbatim.
 */
export async function ingestFile(file: File): Promise<IngestedDocument> {
  const ext = extensionOf(file);
  const title = stripExtension(file.name) || "Untitled";

  switch (ext) {
    case "txt":
    case "md":
    case "text":
      return { title, text: await parseTxt(file) };
    case "pdf": {
      // Loaded on demand so pdf.js (~1.4 MB) isn't in the initial bundle.
      const { parsePdf } = await import("./pdf.js");
      return { title, text: await parsePdf(file) };
    }
    case "epub": {
      const { parseEpub } = await import("./epub.js");
      return { title, text: await parseEpub(file) };
    }
    default:
      throw new Error(
        `Unsupported file type ".${ext || file.type}". Supported: .txt, .md, .pdf, .epub.`
      );
  }
}
