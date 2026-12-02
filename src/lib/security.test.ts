import { describe, expect, it } from "vitest";
import { pseudonym, rateLimit, safeRedirectPath, sniffMime } from "./security";

describe("safeRedirectPath", () => {
  it.each(["/profilo", "/prodotto/x/recensisci?a=1"])("accetta %s", (p) => {
    expect(safeRedirectPath(p)).toBe(p);
  });
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "\\\\evil.com", "javascript:alert(1)", "/\nx", 42, null])(
    "rifiuta %s",
    (p) => {
      expect(safeRedirectPath(p)).toBe("/");
    },
  );
});

describe("sniffMime", () => {
  it("riconosce i formati ammessi", () => {
    expect(sniffMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffMime(new TextEncoder().encode("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(sniffMime(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
  });
  it("rifiuta HTML e SVG travestiti da immagine", () => {
    expect(sniffMime(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(sniffMime(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("rateLimit", () => {
  it("blocca oltre il limite e si azzera dopo la finestra", () => {
    const k = `t-${Math.random()}`;
    expect([1, 2, 3].map(() => rateLimit(k, 2, 1000, 0))).toEqual([true, true, false]);
    expect(rateLimit(k, 2, 1000, 1001)).toBe(true);
  });
});

describe("pseudonym", () => {
  it("non rivela nulla dell'email", () => {
    expect(pseudonym("abcdef12-3456-4789-8abc-def012345678")).toBe("Utente ABCDE");
  });
});
