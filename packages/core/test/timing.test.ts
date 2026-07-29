import { describe, it, expect } from "vitest";
import { dwellMs, buildSchedule, indexAtElapsed } from "../src/timing.js";
import { Token } from "../src/types.js";

function tok(text: string, opts: Partial<Token> = {}): Token {
  return {
    index: 0,
    text,
    start: 0,
    end: text.length,
    trailing: " ",
    orp: 0,
    endsSentence: false,
    endsClause: false,
    ...opts,
  };
}

describe("dwellMs", () => {
  it("base dwell = 60000/wpm for short plain words", () => {
    expect(dwellMs(tok("hello"), { wpm: 300 })).toBe(200); // len 5 <= 6, no penalty
    expect(dwellMs(tok("worlds"), { wpm: 300 })).toBe(200); // len 6, still no penalty
  });

  it("adds time for long words", () => {
    // len 10 -> max(0,10-6)=4, *0.05=0.2 -> 200*1.2
    expect(dwellMs(tok("javascript"), { wpm: 300 })).toBeCloseTo(240, 6);
  });

  it("multiplies for sentence and clause enders", () => {
    expect(dwellMs(tok("end.", { endsSentence: true }), { wpm: 300 })).toBe(400);
    expect(dwellMs(tok("and,", { endsClause: true }), { wpm: 300 })).toBe(300);
  });

  it("applies the minimum dwell floor at very high WPM", () => {
    expect(dwellMs(tok("hi"), { wpm: 6000 })).toBe(60); // base 10ms -> floored to 60
  });

  it("throws on non-positive WPM", () => {
    expect(() => dwellMs(tok("x"), { wpm: 0 })).toThrow();
  });
});

describe("buildSchedule + indexAtElapsed", () => {
  const tokens = [tok("aaaa"), tok("bbbb"), tok("cccc")]; // each 200ms @300wpm
  const schedule = buildSchedule(tokens, { wpm: 300 });

  it("is cumulative and strictly increasing", () => {
    expect(schedule).toEqual([200, 400, 600]);
  });

  it("maps elapsed time to the displayed token", () => {
    expect(indexAtElapsed(schedule, 0)).toBe(0);
    expect(indexAtElapsed(schedule, 199)).toBe(0);
    expect(indexAtElapsed(schedule, 200)).toBe(1); // token 0 finished exactly at 200
    expect(indexAtElapsed(schedule, 399)).toBe(1);
    expect(indexAtElapsed(schedule, 400)).toBe(2);
    expect(indexAtElapsed(schedule, 600)).toBe(3); // == length => finished
    expect(indexAtElapsed(schedule, 99999)).toBe(3);
  });
});
