import { expect, test } from "@playwright/test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { comoPerfil, shot } from "./apoyo";

// Etiquetas QR: armar el sello, juntar la hoja, imprimir y que el QR se lea.
// El QR se lee con un decodificador real a partir de capturas del navegador:
// lo que se prueba es lo que se ve (y lo que se imprime), con el logo encima.

const DIRECCION = "http://192.168.0.20:8080";

/** Lee el QR de un elemento de la página (captura PNG → jsQR). */
async function leerQr(locator) {
  const png = PNG.sync.read(await locator.screenshot());
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data ?? null;
}

async function crearLibros(request, perfil, sfx, cantidad) {
  const headers = { "X-Perfil-Id": String(perfil.idUsuario) };
  const bib = await (await request.post("/api/bibliotecas", { headers, data: { nombre: `Estudio ${sfx}`, cantidadEstantes: 3 } })).json();
  const ids = [];
  for (let i = 1; i <= cantidad; i++) {
    const r = await request.post("/api/libros", {
      headers,
      data: {
        titulo: `Etiquetable ${i} ${sfx}`, paginas: 100 + i, ubicacionId: bib.estantes[i % 3].idUbicacion,
        autores: [{ nombre: "Julio Cortázar", sexo: "M", paisNombre: "Argentina" }],
        generos: [{ descripcion: "Novela" }],
        editoriales: [{ nombre: "Sudamericana", paisNombre: "Argentina" }],
      },
    });
    expect(r.status()).toBe(201);
    ids.push((await r.json()).idLibro);
  }
  return { bib, ids };
}

test.describe.configure({ mode: "serial" });

test("sello, hoja de etiquetas, impresión y QR que se lee", async ({ page, request }, info) => {
  const perfil = await comoPerfil(page, "Ramiro");
  const sfx = `${info.project.name}-${Date.now().toString(36)}`;
  const { bib, ids } = await crearLibros(request, perfil, sfx, 7);
  // El sello es uno para toda la casa: se arranca del de fábrica
  await request.put("/api/sello", { data: { nombre: "Mi Biblioteca", lema: "Ex libris", logo: "libro-abierto", tinta: "tinta" } });
  // …y con la hoja vacía (la comparten todas las corridas)
  const previas = (await (await request.get("/api/etiquetas")).json()).filter((e) => e.enHoja).map((e) => e.idLibro);
  if (previas.length) await request.post("/api/etiquetas/impresas", { data: { ids: previas } });

  // Desde la ficha: «Etiqueta QR» → agregar a la hoja
  await page.goto(`/libros/${ids[0]}`);
  await page.getByRole("button", { name: "Etiqueta QR" }).click();
  const dialogo = page.getByRole("dialog");
  await expect(dialogo.getByRole("img", { name: new RegExp(`Código QR que abre «Etiquetable 1 ${sfx}»`) })).toBeVisible();
  await dialogo.getByRole("button", { name: /Agregar a la hoja|Imprimir otra/ }).click();
  await expect(dialogo.getByText(/Está en la hoja para imprimir/)).toBeVisible();
  await shot(page, info, "qr-01-dialogo");
  await dialogo.getByRole("link", { name: /Ver la hoja|Sello y hoja/ }).click();

  // El sello: nombre, búho, bordó y la dirección de la compu
  await expect(page.getByRole("heading", { name: "Etiquetas QR" })).toBeVisible();
  await page.getByLabel("Nombre de la biblioteca").fill("Biblioteca de los Abadie");
  await page.getByLabel("Lema").fill("Ex libris");
  await page.getByRole("button", { name: "Búho" }).click();
  await page.getByRole("button", { name: "Bordó" }).click();
  await page.getByLabel("Dirección que abre el QR").fill(DIRECCION);
  await page.getByRole("button", { name: "Guardar sello" }).click();
  await expect(page.getByText("Sello guardado")).toBeVisible();
  const sello = await (await request.get("/api/sello")).json();
  expect(sello).toMatchObject({ nombre: "Biblioteca de los Abadie", logo: "buho", tinta: "bordo", direccion: DIRECCION });

  // Todos los de esa biblioteca a la hoja
  await page.getByRole("button", { name: "Los de una biblioteca" }).click();
  await page.getByRole("menuitem", { name: new RegExp(bib.nombre) }).click();
  await expect(page.getByText(`${ids.length} etiquetas · 1 hoja A4`)).toBeVisible();
  await shot(page, info, "qr-02-etiquetas");

  // El QR de la muestra del sello (con el búho encima) se lee y abre una ficha en la compu
  const muestra = page.getByRole("img", { name: /Código QR que abre/ }).first();
  expect(await leerQr(muestra)).toMatch(new RegExp(`^${DIRECCION}/l/\\d+$`));

  // Impresión: solo las hojas, en milímetros reales; cada QR se lee
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#root")).toBeHidden();
  const impresion = page.locator("#impresion-etiquetas");
  await expect(impresion).toBeVisible();
  const qrs = impresion.getByRole("img");
  await expect(qrs).toHaveCount(ids.length);
  // Se lee en escritorio (desde donde se imprime): en el celular emulado la hoja
  // A4 desborda la pantalla y la captura de un elemento sale corrida
  for (let i = 0; i < (info.project.use.isMobile ? 0 : 3); i++) {
    const nombre = await qrs.nth(i).getAttribute("aria-label");
    const id = ids.find((x, j) => nombre.includes(`«Etiquetable ${j + 1} ${sfx}»`));
    expect(await leerQr(qrs.nth(i))).toBe(`${DIRECCION}/l/${id}`);
  }
  await shot(page, info, "qr-03-impresion");
  await page.emulateMedia({ media: "screen" });

  // El enlace corto del QR abre la ficha
  await page.goto(`/l/${ids[2]}`);
  await expect(page).toHaveURL(new RegExp(`/libros/${ids[2]}$`));
  await expect(page.getByRole("heading", { name: `Etiquetable 3 ${sfx}` })).toBeVisible();

  // Ya impresas: la hoja queda vacía y no vuelven a aparecer entre las que faltan
  await page.goto("/etiquetas");
  await page.getByRole("button", { name: "Ya las imprimí" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sí, marcarlas como impresas" }).click();
  await expect(page.getByText("La hoja está vacía")).toBeVisible();
  const etiquetas = await (await request.get("/api/etiquetas")).json();
  for (const id of ids) expect(etiquetas.find((e) => e.idLibro === id)).toMatchObject({ enHoja: false });
});
