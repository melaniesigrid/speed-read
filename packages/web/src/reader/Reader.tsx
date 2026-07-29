import type { Token } from "@rsvp/core";

function WordParts({ text, orp }: { text: string; orp: number }) {
  // `orp` is a CODE-POINT index, so split with Array.from to stay emoji-safe.
  const chars = Array.from(text);
  const i = Math.min(Math.max(orp, 0), chars.length - 1);
  return (
    <>
      <span className="reader__pre">{chars.slice(0, i).join("")}</span>
      <span className="reader__anchor">{chars[i] ?? ""}</span>
      <span className="reader__post">{chars.slice(i + 1).join("")}</span>
    </>
  );
}

interface ReaderProps {
  token: Token | undefined;
  total: number;
  index: number;
  placeholder: string;
  onSeek: (index: number) => void;
}

export function Reader({ token, total, index, placeholder, onSeek }: ReaderProps) {
  const hasContent = total > 0;
  return (
    <div className="stage">
      {/*
        The flashing word is aria-hidden: announcing every word would flood a
        screen reader. SR users get the StaticView (full text) instead.
      */}
      <div className="reader" aria-hidden="true">
        <span className="reader__guide reader__guide--top" />
        <span className="reader__guide reader__guide--bottom" />
        {token ? (
          <WordParts text={token.text} orp={token.orp} />
        ) : (
          <div className="reader__empty">{placeholder}</div>
        )}
      </div>

      <div className="scrubber">
        <span>{hasContent ? index + 1 : 0}</span>
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={index}
          disabled={!hasContent}
          aria-label="Reading position"
          onChange={(e) => onSeek(Number(e.target.value))}
        />
        <span>{total}</span>
      </div>
    </div>
  );
}
