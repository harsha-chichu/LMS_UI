import { describe, expect, it } from "vitest";
import { levelOf, rmsOf } from "@/lib/audio-level";

describe("rmsOf", () => {
  it("is 0 for silence and for no samples", () => {
    expect(rmsOf(new Uint8Array(512).fill(128))).toBe(0);
    expect(rmsOf(new Uint8Array(0))).toBe(0);
  });

  it("measures a square wave by its amplitude", () => {
    const wave = Uint8Array.from({ length: 512 }, (_, i) => (i % 2 === 0 ? 128 + 64 : 128 - 64));
    expect(rmsOf(wave)).toBeCloseTo(0.5, 5);
  });
});

describe("levelOf", () => {
  it("scales speech-range RMS into 0–1 and clamps", () => {
    expect(levelOf(0)).toBe(0);
    expect(levelOf(0.1)).toBeCloseTo(0.6, 5);
    expect(levelOf(0.5)).toBe(1);
    expect(levelOf(-1)).toBe(0);
  });
});
