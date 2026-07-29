import { useRef, useState } from "react";
import { ingestFile } from "./ingest/index.js";

interface SourcePanelProps {
  /** Called with the loaded text + a title once the user supplies content. */
  onLoad: (text: string, title: string) => void;
}

type Tab = "paste" | "upload";

export function SourcePanel({ onLoad }: SourcePanelProps) {
  const [tab, setTab] = useState<Tab>("paste");
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const { text, title } = await ingestFile(file);
      if (!text.trim()) throw new Error("That file produced no readable text.");
      onLoad(text, title);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read that file.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="source" aria-label="Add reading material">
      <div className="source__tabs" role="tablist">
        <button
          className="tab"
          role="tab"
          aria-selected={tab === "paste"}
          onClick={() => setTab("paste")}
        >
          Paste text
        </button>
        <button
          className="tab"
          role="tab"
          aria-selected={tab === "upload"}
          onClick={() => setTab("upload")}
        >
          Upload file
        </button>
      </div>

      {tab === "paste" ? (
        <>
          <textarea
            className="paste"
            placeholder="Paste an article, a chapter, or any text you want to read…"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-label="Text to read"
          />
          <div className="controls controls--stacked">
            <button
              className="btn btn--primary"
              disabled={!pasted.trim()}
              onClick={() => onLoad(pasted, "Pasted text")}
            >
              Load text
            </button>
            <span className="kbd-hint">
              Once loaded: <kbd>Space</kbd> play/pause · <kbd>←</kbd>/
              <kbd>→</kbd> seek · <kbd>↑</kbd>/<kbd>↓</kbd> speed
            </span>
          </div>
        </>
      ) : (
        <div
          className={`drop${dragOver ? " drop--over" : ""}`}
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          aria-describedby="upload-instructions"
        >
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.md,.text,.pdf,.epub"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
          {busy ? (
            <span className="busy">Reading file…</span>
          ) : (
            <span>
              <strong>Drop a file here</strong> or click to browse
              <br />
              <span id="upload-instructions" className="note">
                .txt · .md · .pdf · .epub — parsed on your device
              </span>
            </span>
          )}
        </div>
      )}

      {error && <p className="note note--error">{error}</p>}
    </section>
  );
}
