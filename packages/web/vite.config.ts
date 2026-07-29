import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/speed-read/",
  plugins: [react()],
  // pdfjs-dist ships its worker as a separate ESM entry; Vite handles it via the
  // `?url` import in src/ingest/pdf.ts. No extra config needed for v1.
  server: { port: 5173, open: true },
});
