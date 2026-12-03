import { describe, expect, it } from "vitest";
import {
  autoresTexto, created, emptyForm, existing, fromDraft, fromLibro, fromTypedText, isDirty, resolveItem, toPayload, validate,
} from "./bookForm";
import { matchesQuery, normalize } from "./text";
import { newId } from "./ids";

const catalogs = {
  autores: [
    { idAutor: 1, nombre: "Gabriel García Márquez", pais: "Colombia" },
    { idAutor: 2, nombre: "aaa", pais: "Argentina" },
    { idAutor: 3, nombre: "aaa", pais: "Uruguay" },
  ],
  editoriales: [{ idEditorial: 10, nombre: "Sudamericana", pais: "Argentina" }],
  generos: [{ idGenero: 5, descripcion: "Novela" }],
  paises: [{ idPais: 1, nombre: "Uruguay" }],
};

describe("validate: mismas reglas y claves que LibroRequest", () => {
  it("formulario vacío marca cada campo obligatorio", () => {
    expect(validate(emptyForm())).toEqual({
      titulo: "Ingresá el título",
      paginas: "Ingresá la cantidad de páginas",
      ubicacionId: "Elegí en qué biblioteca y estante va el libro",
      autores: "Agregá al menos un autor o marcá el libro como sin autor",
      editoriales: "Agregá al menos una editorial",
      generos: "Agregá al menos un género",
    });
  });

  it("sin autor: sin autores es válido; con autores es un error (mismo texto que el backend)", () => {
    const base = { ...emptyForm(), titulo: "Constitución", paginas: "120", ubicacionId: 1 };
    expect(validate({ ...base, sinAutor: true }).autores).toBeUndefined();
    expect(validate({ ...base, sinAutor: true, autores: [existing("autores", catalogs.autores[0])] }).autores)
      .toBe("Marcaste el libro como sin autor: quitá los autores o desmarcá la opción");
    expect(toPayload({ ...base, sinAutor: true })).toMatchObject({ autores: [], sinAutor: true });
    expect(toPayload({ ...base, autores: [existing("autores", catalogs.autores[0])] }).sinAutor).toBe(false);
    expect(isDirty({ ...emptyForm(), sinAutor: true })).toBe(true);
  });

  it("páginas: entero entre 1 y 20000", () => {
    const base = { ...emptyForm(), titulo: "x" };
    expect(validate({ ...base, paginas: "0" }).paginas).toBe("Las páginas tienen que ser un número mayor a 0");
    expect(validate({ ...base, paginas: "12.5" }).paginas).toBe("Las páginas tienen que ser un número entero");
    expect(validate({ ...base, paginas: "20001" }).paginas).toBe("Las páginas no pueden superar 20000");
    expect(validate({ ...base, paginas: "320" }).paginas).toBeUndefined();
  });

  it("título solo espacios o demasiado largo", () => {
    expect(validate({ ...emptyForm(), titulo: "   " }).titulo).toBe("Ingresá el título");
    expect(validate({ ...emptyForm(), titulo: "a".repeat(256) }).titulo).toMatch(/255/);
  });

  it("autor nuevo exige sexo y país; resolver pendiente bloquea", () => {
    const form = {
      ...emptyForm(), titulo: "T", paginas: "10", ubicacionId: 1,
      autores: [created("Nadie Conocido"), { kind: "resolver", key: "r", detectado: "AAA", candidatos: [] }],
      editoriales: [{ ...created("Nueva Ed"), pais: { nombre: "Chile" } }],
      generos: [existing("generos", catalogs.generos[0])],
    };
    const e = validate(form);
    expect(e["autores[0].sexo"]).toBe("Elegí el sexo de «Nadie Conocido»");
    expect(e["autores[0].pais"]).toBe("Elegí el país de «Nadie Conocido»");
    expect(e["autores[1]"]).toMatch(/Elegí cuál es «AAA»/);
    expect(e["editoriales[0].pais"]).toBeUndefined();
  });
});

describe("toPayload", () => {
  it("existentes por ID y nuevos con sus datos", () => {
    const form = {
      titulo: "  Rayuela ", paginas: "600", ubicacionId: 111,
      autores: [existing("autores", catalogs.autores[0]), { ...created("Julio"), sexo: "M", pais: { nombre: "Bélgica" } }],
      editoriales: [{ ...created("Ed"), pais: { idPais: 1, nombre: "Argentina" } }],
      generos: [existing("generos", catalogs.generos[0]), created("Experimental")],
    };
    expect(toPayload(form, "abc")).toEqual({
      titulo: "Rayuela", paginas: 600, ubicacionId: 111,
      autores: [{ idAutor: 1 }, { nombre: "Julio", sexo: "M", paisNombre: "Bélgica" }],
      sinAutor: false,
      editoriales: [{ nombre: "Ed", paisId: 1 }],
      generos: [{ idGenero: 5 }, { descripcion: "Experimental" }],
      clientRequestId: "abc",
    });
  });
});

describe("relaciones por ID estable", () => {
  it("fromLibro usa los IDs de la respuesta aunque haya homónimos", () => {
    const form = fromLibro({
      titulo: "X", paginas: 1, ubicacion: { idUbicacion: 9 },
      autores: [{ idAutor: 3, nombre: "aaa", pais: "Uruguay" }], editoriales: [], generos: [],
    });
    expect(form.autores[0]).toMatchObject({ kind: "existente", id: 3 });
    expect(toPayload(form).autores).toEqual([{ idAutor: 3 }]);
  });

  it("un libro sin autores se edita como sin autor y se muestra «Sin autor»", () => {
    const libro = { titulo: "Robin Hood", paginas: 1, ubicacion: { idUbicacion: 9 }, autores: [], sinAutor: true, editoriales: [], generos: [] };
    expect(fromLibro(libro)).toMatchObject({ autores: [], sinAutor: true });
    expect(toPayload(fromLibro(libro))).toMatchObject({ autores: [], sinAutor: true });
    expect(autoresTexto(libro)).toBe("Sin autor");
    expect(autoresTexto({ autores: [{ nombre: "A" }, { nombre: "B" }] })).toBe("A, B");
  });

  it("texto escrito: usa el existente si es único, si no crea nuevo", () => {
    expect(fromTypedText("autores", "GABRIEL GARCIA MARQUEZ", catalogs.autores)).toMatchObject({ kind: "existente", id: 1 });
    expect(fromTypedText("autores", "aaa", catalogs.autores)).toMatchObject({ kind: "nuevo", nombre: "aaa" });
  });
});

describe("fromDraft (borrador de la foto)", () => {
  const draft = {
    titulo: "Cien años de soledad", paginas: null,
    autores: [
      { nombreDetectado: "Gabriel Garcia Marquez", exacta: true, candidatos: [{ id: 1, nombre: "Gabriel García Márquez" }] },
      { nombreDetectado: "AAA", exacta: false, candidatos: [{ id: 2, nombre: "aaa" }, { id: 3, nombre: "aaa" }], sexo: "M", pais: "Chile" },
      { nombreDetectado: "Autora Nueva", exacta: false, candidatos: [], sexo: "F", pais: "uruguay" },
    ],
    editoriales: [{ nombreDetectado: "Emecé", exacta: false, candidatos: [], sexo: null, pais: "Argentina" }],
    generosSugeridos: [
      { nombreDetectado: "novela", exacta: true, candidatos: [{ id: 5, nombre: "Novela" }] },
      { nombreDetectado: "Realismo mágico", exacta: false, candidatos: [] },
    ],
    advertencias: ["No se encontró la cantidad de páginas."],
  };

  it("precarga el formulario, nunca la ubicación, y deja vacío lo ilegible", () => {
    const r = fromDraft(draft, catalogs);
    expect(r.form.titulo).toBe("Cien años de soledad");
    expect(r.form.paginas).toBe("");
    expect(r.form.ubicacionId).toBeNull();
    expect(r.form.generos).toMatchObject([{ kind: "existente", id: 5 }, { kind: "nuevo", nombre: "Realismo mágico" }]);
    expect(r.form.autores.map((a) => a.kind)).toEqual(["existente", "resolver", "nuevo"]);
    expect(r.form.autores[1].candidatos.map((c) => c.detalle)).toEqual(["Argentina", "Uruguay"]);
    expect(r.detectados).toEqual({ titulo: true, sinAutor: false, paginas: null });
    expect(r.form.sinAutor).toBe(false);
  });

  it("sin autor solo si la IA lo reconoció; no encontrar autores no lo marca", () => {
    const sinAutor = fromDraft({ ...draft, autores: [], sinAutor: true }, catalogs);
    expect(sinAutor.form).toMatchObject({ autores: [], sinAutor: true });
    expect(sinAutor.detectados.sinAutor).toBe(true);
    expect(validate(sinAutor.form).autores).toBeUndefined();

    const noEncontrado = fromDraft({ ...draft, autores: [], sinAutor: false }, catalogs);
    expect(noEncontrado.form).toMatchObject({ autores: [], sinAutor: false });
    expect(validate(noEncontrado.form).autores).toBe("Agregá al menos un autor o marcá el libro como sin autor");
  });

  it("autores y editoriales nuevos llegan con el sexo y el país buscados (país del catálogo si coincide)", () => {
    const { form } = fromDraft(draft, catalogs);
    expect(form.autores[2]).toMatchObject({ kind: "nuevo", sexo: "F", pais: { idPais: 1, nombre: "Uruguay" }, completadoIa: true });
    expect(form.editoriales[0]).toMatchObject({ kind: "nuevo", sexo: "", pais: { nombre: "Argentina" }, completadoIa: true });
    expect(toPayload({ ...form, autores: [] }).editoriales).toEqual([{ nombre: "Emecé", paisNombre: "Argentina" }]);
    expect(form.generos[1].completadoIa).toBeUndefined();
  });

  it("páginas buscadas en internet se marcan como tales", () => {
    expect(fromDraft({ ...draft, paginas: 300, paginasFuente: "INTERNET" }, catalogs).detectados.paginas).toBe("internet");
    expect(fromDraft({ ...draft, paginas: 300, paginasFuente: "FOTO" }, catalogs).detectados.paginas).toBe("foto");
  });

  it("resolver: elegir candidato o crear nuevo", () => {
    const item = fromDraft(draft, catalogs).form.autores[1];
    expect(resolveItem("autores", item, 3, catalogs.autores)).toMatchObject({ kind: "existente", id: 3, detalle: "Uruguay" });
    // Marcarlo como nuevo conserva el sexo y el país buscados
    expect(resolveItem("autores", item, null, catalogs.autores)).toMatchObject({ kind: "nuevo", nombre: "AAA", sexo: "M", pais: { nombre: "Chile" } });
  });
});

describe("texto", () => {
  it("búsqueda sin acentos ni mayúsculas y por palabras", () => {
    expect(normalize("  García-Márquez ")).toBe("garcia marquez");
    expect(matchesQuery("Cien años de soledad Gabriel García Márquez", "garcia soledad")).toBe(true);
    expect(matchesQuery("Rayuela", "rayuela cortazar")).toBe(false);
  });

  it("newId funciona sin crypto.randomUUID (http en la red local)", () => {
    const original = globalThis.crypto.randomUUID;
    Object.defineProperty(globalThis.crypto, "randomUUID", { value: undefined, configurable: true });
    try {
      expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    } finally {
      Object.defineProperty(globalThis.crypto, "randomUUID", { value: original, configurable: true });
    }
  });
});
