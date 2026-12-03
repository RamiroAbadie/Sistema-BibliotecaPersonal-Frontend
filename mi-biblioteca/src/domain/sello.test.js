import { describe, expect, it } from "vitest";
import { LOGOS, TAMANOS, TINTAS, enHojas, inicialesSugeridas, medidasEtiqueta } from "./sello";

const luminancia = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

describe("sello", () => {
  it("todas las tintas son bien oscuras sobre papel blanco (el QR se lee por contraste)", () => {
    for (const t of TINTAS) expect(contraste(t.color, "#FFFFFF"), t.nombre).toBeGreaterThanOrEqual(12);
  });

  it("cada logo tiene un id único y trazos", () => {
    expect(new Set(LOGOS.map((l) => l.id)).size).toBe(LOGOS.length);
    for (const l of LOGOS) if (l.id !== "iniciales") expect(l.d.length, l.id).toBeGreaterThan(0);
  });

  it("sugiere iniciales a partir del nombre", () => {
    expect(inicialesSugeridas("Biblioteca de los Pérez")).toBe("P");
    expect(inicialesSugeridas("Ramiro y Luli")).toBe("RL");
    expect(inicialesSugeridas("Mi Biblioteca")).toBe("M");
    expect(inicialesSugeridas("")).toBe("B");
  });

  it("acomoda varias etiquetas por hoja A4, sin pasarse de la hoja", () => {
    for (const t of TAMANOS) {
      const m = medidasEtiqueta(t.id, "a4");
      expect(m.columnas * m.ancho).toBeLessThanOrEqual(190);
      expect(m.filas * m.alto).toBeLessThanOrEqual(277);
      expect(m.porHoja).toBeGreaterThanOrEqual(12);
    }
    expect(medidasEtiqueta("chica", "a4").porHoja).toBeGreaterThan(medidasEtiqueta("grande", "a4").porHoja);
  });

  it("parte la lista en hojas", () => {
    expect(enHojas([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(enHojas([], 2)).toEqual([]);
  });
});
