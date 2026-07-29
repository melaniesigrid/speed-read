import { describe, it, expect } from "vitest";
import { computeOrp } from "../src/orp.js";

describe("computeOrp (heuristic anchor)", () => {
  it("empty and one-letter words anchor at 0", () => {
    expect(computeOrp("")).toBe(0);
    expect(computeOrp("a")).toBe(0);
  });

  it("uses round((n-1)*0.3) by default, left of centre", () => {
    expect(computeOrp("ab")).toBe(0); // round(0.3)=0
    expect(computeOrp("read")).toBe(1); // round(3*0.3=0.9)=1
    expect(computeOrp("reading")).toBe(2); // round(6*0.3=1.8)=2
  });

  it("caps the anchor on long words (default maxPivotIndex=4)", () => {
    // round(19*0.3)=6, but capped to 4
    expect(computeOrp("internationalization")).toBe(4);
  });

  it("respects custom options", () => {
    expect(computeOrp("reading", { pivotFraction: 0.5 })).toBe(3); // round(6*0.5)=3
    expect(computeOrp("reading", { pivotFraction: 0.5, maxPivotIndex: 2 })).toBe(2);
  });

  it("counts code points, not UTF-16 units (surrogate pairs)", () => {
    // "😀" is one code point but two UTF-16 units; must be treated as length 1.
    expect(computeOrp("😀")).toBe(0);
    // "a😀b" -> 3 code points -> round(2*0.3)=1 -> the emoji.
    expect(computeOrp("a😀b")).toBe(1);
  });
});
