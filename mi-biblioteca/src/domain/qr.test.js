import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import { MARGEN_QR, direccionBase, esDireccionLocal, matrizQr, trazoQr, urlEtiqueta } from "./qr";

// Lo que importa de la etiqueta es que se lea. Estos tests dibujan el QR tal
// como se imprime (con el hueco del logo, y el logo encima) y lo leen con un
// decodificador real.

const PX = 6; // píxeles por módulo

/** Rasteriza la matriz (más lo que se pinte encima) a RGBA. */
function rasterizar(qr, { pintar } = {}) {
  const lado = (qr.n + 2 * MARGEN_QR) * PX;
  const img = new Uint8ClampedArray(lado * lado * 4).fill(255);
  const punto = (x, y, oscuro) => {
    const i = (y * lado + x) * 4;
    const v = oscuro ? 31 : 255; // tinta negra (#1F1B16 en gris) sobre blanco
    img[i] = v; img[i + 1] = v; img[i + 2] = v;
  };
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const f = Math.floor(y / PX) - MARGEN_QR;
      const c = Math.floor(x / PX) - MARGEN_QR;
      const dentro = f >= 0 && c >= 0 && f < qr.n && c < qr.n;
      let oscuro = dentro && qr.oscuro(f, c);
      if (pintar) oscuro = pintar(x / PX - MARGEN_QR, y / PX - MARGEN_QR, oscuro);
      punto(x, y, oscuro);
    }
  }
  return { img, lado };
}

const leer = ({ img, lado }) => jsQR(img, lado, lado, { inversionAttempts: "dontInvert" })?.data;

/** El logo como una mancha oscura que ocupa el hueco (salvo su borde blanco): el peor caso. */
const conLogoMacizo = (qr) => (x, y, oscuro) => {
  if (!qr.hueco) return oscuro;
  const { desde, lado } = qr.hueco;
  const dentro = (v) => v >= desde + 0.6 && v <= desde + lado - 0.6;
  return dentro(x) && dentro(y) ? true : oscuro;
};

const DIRECCIONES = [
  "http://localhost:5173",
  "http://192.168.0.20:8080",
  "http://192.168.100.200:8080",
  "https://biblioteca.local",
  "https://biblioteca-de-los-perez.duckdns.org",
];
const IDS = [1, 7, 42, 365, 1234, 98765];

describe("QR de la etiqueta", () => {
  it("lleva una dirección corta que abre la ficha del libro", () => {
    expect(urlEtiqueta("http://192.168.0.20:8080/", 42)).toBe("http://192.168.0.20:8080/l/42");
    expect(direccionBase({ direccion: null }, "http://localhost:5173")).toBe("http://localhost:5173");
    expect(direccionBase({ direccion: "http://192.168.0.20:8080" }, "http://localhost:5173")).toBe("http://192.168.0.20:8080");
  });

  it("detecta direcciones que no abren desde el celular", () => {
    expect(esDireccionLocal("http://localhost:8080")).toBe(true);
    expect(esDireccionLocal("http://127.0.0.1:8080")).toBe(true);
    expect(esDireccionLocal("http://192.168.0.20:8080")).toBe(false);
    expect(esDireccionLocal("https://biblioteca.local")).toBe(false);
  });

  it.each(DIRECCIONES.flatMap((d) => IDS.map((id) => [urlEtiqueta(d, id)])))("con logo se lee: %s", (url) => {
    const qr = matrizQr(url);
    expect(qr.hueco).not.toBeNull();
    // Hueco vacío y con el logo encima (mancha oscura): las dos se leen
    expect(leer(rasterizar(qr))).toBe(url);
    expect(leer(rasterizar(qr, { pintar: conLogoMacizo(qr) }))).toBe(url);
  });

  it("con logo aguanta además un rayón sobre la etiqueta", () => {
    const url = urlEtiqueta("http://192.168.0.20:8080", 1234);
    const qr = matrizQr(url);
    // Rayón: una franja de un módulo que invierte todo lo que cruza, en diagonal por la mitad de abajo
    const rayon = (x, y, oscuro) => (Math.abs(y - (qr.n * 0.75 + (x - qr.n / 2) * 0.3)) < 0.5 && x > 8 && x < qr.n - 1 ? !oscuro : oscuro);
    const logo = conLogoMacizo(qr);
    expect(leer(rasterizar(qr, { pintar: (x, y, o) => rayon(x, y, logo(x, y, o)) }))).toBe(url);
  });

  it("el hueco del logo es chico y no toca los patrones del QR", () => {
    for (const d of DIRECCIONES) {
      const qr = matrizQr(urlEtiqueta(d, 98765));
      const { lado, desde } = qr.hueco;
      expect(lado % 2).toBe(1);
      expect(desde * 2 + lado).toBe(qr.n); // centrado
      expect(lado / qr.n).toBeLessThanOrEqual(0.26);
      expect((lado * lado) / (qr.n * qr.n)).toBeLessThan(0.07);
    }
  });

  it("si la dirección es tan larga que el logo taparía un patrón de alineación, va sin logo y se lee igual", () => {
    const url = urlEtiqueta("https://una-direccion-muy-pero-muy-larga-para-la-biblioteca.example.org", 123456);
    const qr = matrizQr(url);
    expect(qr.version).toBeGreaterThanOrEqual(7);
    // Desde la versión 7 hay un patrón de alineación justo en el centro
    expect(qr.hueco).toBeNull();
    expect(leer(rasterizar(qr))).toBe(url);
  });

  it("sin logo no deja hueco", () => {
    const qr = matrizQr("http://192.168.0.20:8080/l/1", { conLogo: false });
    expect(qr.hueco).toBeNull();
    expect(leer(rasterizar(qr))).toBe("http://192.168.0.20:8080/l/1");
  });

  it("las direcciones de la casa entran en un QR chico (módulos grandes en el papel)", () => {
    expect(matrizQr(urlEtiqueta("http://192.168.0.20:8080", 1234)).version).toBeLessThanOrEqual(5);
  });

  it("el trazo cubre exactamente los módulos oscuros", () => {
    const qr = matrizQr("http://192.168.0.20:8080/l/9");
    let oscuros = 0;
    for (let f = 0; f < qr.n; f++) for (let c = 0; c < qr.n; c++) if (qr.oscuro(f, c)) oscuros++;
    const area = [...trazoQr(qr).matchAll(/h(\d+)v1/g)].reduce((s, m) => s + Number(m[1]), 0);
    expect(area).toBe(oscuros);
  });
});
