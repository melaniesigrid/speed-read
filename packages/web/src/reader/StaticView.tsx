import { useEffect, useRef } from "react";
import type { TokenStream } from "@rsvp/core";

interface StaticViewProps {
  stream: TokenStream;
  index: number;
}

/**
 * The accessible, non-flashing view of the document: the full text in reading
 * order with the current word marked. Screen-reader and reduced-motion users rely
 * on this. We slice the original source by the current token's UTF-16 offsets
 * (start/end) so the whole document is just three text nodes regardless of length
 * — no per-token spans, so even a full book stays cheap.
 */
export function StaticView({ stream, index }: StaticViewProps) {
  const markRef = useRef<HTMLElement>(null);
  const token = stream.tokens[index];

  useEffect(() => {
    markRef.current?.scrollIntoView({ block: "center", behavior: "auto" });
  }, [index]);

  if (!token) {
    return (
      <div className="static-view" role="region" aria-label="Full text">
        {stream.source}
      </div>
    );
  }

  return (
    <div className="static-view" role="region" aria-label="Full text, current word highlighted">
      {stream.source.slice(0, token.start)}
      <mark ref={markRef}>{stream.source.slice(token.start, token.end)}</mark>
      {stream.source.slice(token.end)}
    </div>
  );
}
