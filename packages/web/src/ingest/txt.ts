/** Plain-text ingestion: the browser already decodes the file as UTF-8 text. */
export async function parseTxt(file: File): Promise<string> {
  return file.text();
}
