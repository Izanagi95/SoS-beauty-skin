import { describe, expect, it } from "vitest";
import { cosine, fromBytes, normalize, toBytes } from "./clip";

describe("impronte visive", () => {
  it("normalizza a lunghezza 1 e misura la somiglianza", () => {
    const a = normalize(new Float32Array([3, 4]));
    expect(a[0]).toBeCloseTo(0.6);
    expect(cosine(a, a)).toBeCloseTo(1);
    expect(cosine(a, normalize(new Float32Array([-4, 3])))).toBeCloseTo(0);
  });

  it("vettore nullo non diventa NaN", () => {
    expect([...normalize(new Float32Array([0, 0]))]).toEqual([0, 0]);
  });

  it("salva e rilegge i byte senza perdite, anche da una vista con offset", () => {
    const v = new Float32Array([0.25, -1.5, 3]);
    const bytes = toBytes(v);
    const padded = new Uint8Array(bytes.length + 4);
    padded.set(bytes, 4);
    expect([...fromBytes(padded.subarray(4))]).toEqual([0.25, -1.5, 3]);
  });
});
