import { describe, it, expect } from "vitest";
import { tokenize, detokenize } from "../src/tokenize.js";

describe("tokenize / detokenize round-trip (lossless)", () => {
  const cases = [
    "Hello world",
    "  leading and trailing  ",
    "multiple    internal   spaces",
    "line one\nline two\ttabbed",
    "", // empty
    "   ", // whitespace only
    "single",
    "don't can't won't", // contractions stay intact
    "well-known state-of-the-art", // hyphens stay intact
    "Pi is 3.14159 and e is 2.71828", // numerals
    "Unicode: café naïve façade", // accents
    "emoji 😀 and 𝔘nicode 𠀀 chars", // surrogate pairs
    "Non\u00a0breaking\u00a0spaces here", // NBSP is whitespace under \s
  ];

  for (const src of cases) {
    it(`round-trips: ${JSON.stringify(src)}`, () => {
      expect(detokenize(tokenize(src))).toBe(src);
    });
  }
});

describe("tokenize structure", () => {
  it("produces correct offsets and trailing", () => {
    const { tokens, leading } = tokenize("ab  cd");
    expect(leading).toBe("");
    expect(tokens).toHaveLength(2);
    expect(tokens[0]).toMatchObject({ text: "ab", start: 0, end: 2, trailing: "  " });
    expect(tokens[1]).toMatchObject({ text: "cd", start: 4, end: 6, trailing: "" });
  });

  it("captures leading whitespace separately", () => {
    const { tokens, leading } = tokenize("\n  word");
    expect(leading).toBe("\n  ");
    expect(tokens[0].start).toBe(3);
    expect(tokens[0].text).toBe("word");
  });

  it("empty source yields no tokens", () => {
    expect(tokenize("").tokens).toHaveLength(0);
  });
});

describe("sentence / clause classification (heuristic)", () => {
  it("flags sentence enders, including after closing quotes", () => {
    expect(tokenize("End.").tokens[0].endsSentence).toBe(true);
    expect(tokenize('said.”').tokens[0].endsSentence).toBe(true);
    expect(tokenize("Really?!").tokens[0].endsSentence).toBe(true);
  });

  it("flags clause enders", () => {
    expect(tokenize("him,").tokens[0].endsClause).toBe(true);
    expect(tokenize("this:").tokens[0].endsClause).toBe(true);
  });

  it("plain words are neither", () => {
    const t = tokenize("plain").tokens[0];
    expect(t.endsSentence).toBe(false);
    expect(t.endsClause).toBe(false);
  });

  it("documents the abbreviation false positive (expected limitation)", () => {
    // This SHOULD be a sentence boundary only sometimes, but the heuristic
    // cannot tell — it flags the trailing period. Asserting current behaviour.
    expect(tokenize("U.S.A.").tokens[0].endsSentence).toBe(true);
  });
});
