/*
 * EPUB text extraction.
 *
 * Approach: an EPUB is a ZIP archive of XHTML documents. Rather than depend on a
 * heavier rendering library, we unzip with JSZip, follow the standard discovery
 * chain (META-INF/container.xml -> the OPF package -> its <spine>), and pull the
 * textContent out of each spine document in reading order with the browser's
 * DOMParser. This is robust and dependency-light, but:
 * - It strips all markup, so footnote/figure/table structure is flattened to text.
 * - It assumes a conformant EPUB 2/3 container. Malformed archives may throw; the
 *   caller surfaces the error to the user rather than guessing.
 */
import JSZip from "jszip";

function dirname(path: string): string {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i + 1);
}

/** Resolve an href relative to the OPF file's directory, normalising `../`. */
function resolveHref(opfDir: string, href: string): string {
  const stack: string[] = [];
  for (const part of (opfDir + href).split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") stack.pop();
    else stack.push(part);
  }
  return stack.join("/");
}

export async function parseEpub(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const parser = new DOMParser();

  // 1. Locate the OPF package file via the container manifest.
  const containerXml = await zip.file("META-INF/container.xml")?.async("text");
  if (!containerXml) throw new Error("Not a valid EPUB (missing META-INF/container.xml).");
  const container = parser.parseFromString(containerXml, "application/xml");
  const opfPath = container.querySelector("rootfile")?.getAttribute("full-path");
  if (!opfPath) throw new Error("EPUB container does not reference a package file.");

  // 2. Read the OPF: map manifest ids -> hrefs, then walk the spine in order.
  const opfXml = await zip.file(opfPath)?.async("text");
  if (!opfXml) throw new Error("EPUB package file could not be read.");
  const opf = parser.parseFromString(opfXml, "application/xml");
  const opfDir = dirname(opfPath);

  const manifest = new Map<string, string>();
  for (const item of Array.from(opf.querySelectorAll("manifest > item"))) {
    const id = item.getAttribute("id");
    const href = item.getAttribute("href");
    if (id && href) manifest.set(id, href);
  }

  const spine = Array.from(opf.querySelectorAll("spine > itemref"))
    .map((ref) => ref.getAttribute("idref"))
    .filter((id): id is string => Boolean(id));

  // 3. Extract readable text from each spine document.
  const chunks: string[] = [];
  for (const idref of spine) {
    const href = manifest.get(idref);
    if (!href) continue;
    const fullPath = resolveHref(opfDir, href);
    const html = await zip.file(fullPath)?.async("text");
    if (!html) continue;
    const doc = parser.parseFromString(html, "application/xhtml+xml");
    const body = doc.body ?? doc.documentElement;
    const text = (body?.textContent ?? "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (text) chunks.push(text);
  }

  if (chunks.length === 0) throw new Error("No readable text found in this EPUB.");
  return chunks.join("\n\n");
}
