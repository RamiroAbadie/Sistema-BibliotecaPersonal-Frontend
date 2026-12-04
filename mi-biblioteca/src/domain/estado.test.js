import { describe, expect, it } from "vitest";
import { estadoTexto, eventoDetalle, eventoTexto, situacionTexto } from "./estado";
import { avatarDe } from "./avatares";
import { spineDepth, spineWidth } from "./spines";

const living2 = { idUbicacion: 11, idBiblioteca: 1, biblioteca: "Biblioteca del living", estante: 2 };
const luli = { idUsuario: 2, nombre: "Luli" };

describe("estado del ejemplar", () => {
  it("distingue el estante habitual del estado actual", () => {
    const libro = { titulo: "Rayuela", ubicacion: living2, estado: "LEYENDO", tenedor: luli };
    expect(situacionTexto(libro, { idUsuario: 9 })).toBe("Lo está leyendo Luli · Estante habitual: Biblioteca del living, estante 2");
    expect(situacionTexto(libro, luli)).toBe("Lo estás leyendo vos · Estante habitual: Biblioteca del living, estante 2");
    expect(situacionTexto({ ...libro, estado: "FUERA" }, null)).toBe("Fuera del estante · lo tiene Luli · Estante habitual: Biblioteca del living, estante 2");
    expect(situacionTexto({ ...libro, estado: "EN_ESTANTE", tenedor: null }, luli)).toBe("Biblioteca del living, estante 2");
    expect(estadoTexto({ ...libro, estado: "EN_ESTANTE" })).toBeNull();
    // Un backend anterior (sin estado) se trata como en el estante
    expect(estadoTexto({ titulo: "X", ubicacion: living2 })).toBeNull();
  });
});

describe("eventos como oraciones", () => {
  const ramiro = { idUsuario: 1, nombre: "Ramiro" };
  const teresa = { idUsuario: 4, nombre: "Teresa" };
  const est = (n, b = "Living") => ({ idUbicacion: 10 + n, idBiblioteca: 1, biblioteca: b, estante: n });

  it("usa nombres de personas, bibliotecas y estantes", () => {
    expect(eventoTexto({ tipo: "MOVIDO", libroTitulo: "Rayuela", actor: { idUsuario: 3, nombre: "Alejandro" }, origen: est(2), destino: est(4) }))
      .toBe("Alejandro movió Rayuela del estante 2 al estante 4 (Living)");
    expect(eventoTexto({ tipo: "MOVIDO", libroTitulo: "Rayuela", actor: ramiro, origen: est(2), destino: est(1, "Oficina") }))
      .toBe("Ramiro movió Rayuela de Living · estante 2 a Oficina · estante 1");
    expect(eventoTexto({ tipo: "LEYENDO", libroTitulo: "Rayuela", actor: luli, tenedor: luli, origen: est(4) }))
      .toBe("Luli sacó Rayuela para leerlo");
    expect(eventoTexto({ tipo: "DEVUELTO", libroTitulo: "Rayuela", actor: teresa, tenedor: luli, destino: est(4) }))
      .toBe("Teresa devolvió Rayuela a Living · estante 4 (lo tenía Luli)");
    expect(eventoTexto({ tipo: "FUERA", libroTitulo: "Rayuela", actor: luli, tenedor: ramiro, origen: est(4) }))
      .toBe("Luli sacó Rayuela del estante: lo tiene Ramiro");
    expect(eventoTexto({ tipo: "ELIMINADO", libroTitulo: "Rayuela", actor: teresa, idLibro: null }))
      .toBe("Teresa eliminó Rayuela del catálogo");
    expect(eventoTexto({ tipo: "LEIDO", libroTitulo: "Rayuela", actor: luli, tenedor: luli }))
      .toBe("Luli terminó de leer Rayuela");
    expect(eventoTexto({ tipo: "LEIDO", libroTitulo: "Rayuela", actor: teresa, tenedor: luli }))
      .toBe("Teresa anotó que Luli terminó de leer Rayuela");
  });

  it("explica de dónde salió y el estante habitual nuevo", () => {
    expect(eventoDetalle({ tipo: "LEYENDO", origen: est(4) })).toBe("Estaba en Living · estante 4");
    expect(eventoDetalle({ tipo: "DEVUELTO", origen: est(4), destino: est(5) })).toBe("Nuevo estante habitual (antes: Living · estante 4)");
    expect(eventoDetalle({ tipo: "DEVUELTO", destino: est(4) })).toBeNull();
  });
});

describe("volumen y avatares", () => {
  it("grosor según páginas con límites, neutro sin páginas", () => {
    expect(spineWidth(null)).toBe(1);
    expect(spineWidth(20)).toBe(0.6);
    expect(spineWidth(50000)).toBe(1.6);
    expect(spineDepth(null)).toBe(spineDepth(undefined));
    expect(spineDepth(1200)).toBeGreaterThan(spineDepth(120));
  });

  it("avatar estable aunque falte la clave", () => {
    expect(avatarDe({ idUsuario: 5, avatar: "luna" }).clave).toBe("luna");
    expect(avatarDe({ idUsuario: 5, avatar: null })).toEqual(avatarDe({ idUsuario: 5, avatar: "inventado" }));
  });
});
