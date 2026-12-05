import { expect, test } from "@playwright/test";
import { comoPerfil, shot } from "./apoyo";

async function contar(request) {
  const [libros, autores, editoriales, generos, paises] = await Promise.all(
    ["libros", "autores", "editoriales", "generos", "paises"].map((r) => request.get(`/api/${r}`).then((x) => x.json())),
  );
  return { libros: libros.length, autores: autores.length, editoriales: editoriales.length, generos: generos.length, paises: paises.length };
}

/** JPEG real generado en el navegador (la app lo achica y lo sube). */
async function jpeg(page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 600; c.height = 900;
    const g = c.getContext("2d");
    g.fillStyle = "#24584A"; g.fillRect(0, 0, 600, 900);
    g.fillStyle = "#F6F1E7"; g.font = "bold 64px serif"; g.fillText("EL ALEPH", 120, 300);
    g.font = "36px serif"; g.fillText("Jorge Luis Borges", 140, 380);
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  });
  return { name: "tapa.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") };
}

test.describe.configure({ mode: "serial" });

// Todos estos recorridos los hace Ramiro (el selector y los demás perfiles: familia.spec.js)
test.beforeEach(async ({ page }) => { await comoPerfil(page, "Ramiro"); });

test("crear una biblioteca desde la app (base vacía)", async ({ page }, info) => {
  await page.goto("/estantes");
  await page.getByRole("button", { name: "Nuevo lugar" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Nombre", { exact: true }).fill(`Living ${info.project.name}`);
  await dialogo.getByLabel("Cantidad de estantes").fill("4");
  await dialogo.getByRole("button", { name: "Usar este modelo" }).click();
  await dialogo.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("link", { name: new RegExp(`Living ${info.project.name}`) })).toBeVisible();
});

test("una mesa de una sola superficie y un mueble de cubos con un cubo pintado", async ({ page }, info) => {
  const P = info.project.name;
  await page.goto("/estantes");
  await page.getByRole("button", { name: "Nuevo lugar" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByText("Mesa, escritorio o mesa de luz").click();
  await expect(dialogo.getByRole("radio", { name: /^Mesa/ })).toBeChecked();
  await dialogo.getByLabel("Nombre", { exact: true }).fill(`Mesa ratona ${P}`);
  await dialogo.getByRole("radiogroup", { name: "Color del mueble" }).getByRole("radio", { name: "Nogal" }).locator("..").click();
  await shot(page, info, "09-nuevo-lugar-mesa");
  await dialogo.getByRole("button", { name: "Guardar" }).click();
  // En la lista dice su forma, como «6 estantes» en una biblioteca
  await expect(page.getByRole("link", { name: new RegExp(`Mesa ratona ${P}`) })).toContainText("Una superficie");

  // Cubos de 3×3: al del medio le pongo nombre y lo pinto de rojo
  await page.getByRole("button", { name: "Nuevo lugar" }).click();
  await dialogo.getByLabel("Nombre", { exact: true }).fill(`Cubos ${P}`);
  await dialogo.getByRole("radiogroup", { name: "Color del mueble" }).getByRole("radio", { name: "Blanco" }).locator("..").click();
  await dialogo.getByRole("combobox", { name: "Modelo" }).click();
  await page.getByRole("option", { name: "Cubos" }).click();
  await dialogo.getByRole("button", { name: "Usar este modelo" }).click();
  await dialogo.getByRole("button", { name: /^Estante 5:/ }).click();
  await dialogo.getByLabel(/Nombre de este estante/).fill("Revistas");
  await dialogo.getByRole("radiogroup", { name: "Color del fondo" }).getByRole("radio", { name: "Rojo" }).locator("..").click();
  await shot(page, info, "10-editor-cubos");
  await dialogo.getByRole("button", { name: "Guardar" }).click();
  await page.getByRole("link", { name: new RegExp(`Cubos ${P}`) }).click();
  await expect(page.getByRole("heading", { name: "Revistas" })).toBeVisible();
  await expect(page.getByText(/fila 2 de 3 desde abajo, al medio · 0 libros/)).toBeVisible();
  await shot(page, info, "11-cubos");
});

test("cancelar después de analizar no crea nada", async ({ page, request }, info) => {
  const antes = await contar(request);
  await page.goto("/agregar");
  await page.getByTestId("input-galeria").setInputFiles(await jpeg(page));
  await expect(page.getByRole("img", { name: /Vista previa/ })).toBeVisible();
  await shot(page, info, "02-vista-previa");
  await page.getByRole("button", { name: "Analizar foto" }).click();
  await expect(page.getByText("Revisá lo que leímos de la foto")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Descartar" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await contar(request)).toEqual(antes);
});

test("alta desde foto: revisar, corregir, ubicar y guardar", async ({ page, request }, info) => {
  const antes = await contar(request);
  await page.goto("/");
  await shot(page, info, "00-inicio");
  await page.getByRole("link", { name: /Agregar/ }).first().click();
  await expect(page.getByRole("heading", { name: "Agregar libro" })).toBeVisible();
  await shot(page, info, "01-agregar");

  await page.getByTestId("input-galeria").setInputFiles(await jpeg(page));
  await page.getByRole("button", { name: "Analizar foto" }).click();
  await expect(page.getByText("Revisá lo que leímos de la foto")).toBeVisible();
  expect((await contar(request)).libros).toBe(antes.libros); // analizar no guarda

  const titulo = page.getByLabel("Título");
  await expect(titulo).toHaveValue("El Aleph");
  await titulo.fill(`El Aleph (${info.project.name})`);
  await expect(page.getByLabel("Páginas")).toHaveValue("146");

  // Autor/editorial nuevos (o ya existentes si otro proyecto los creó antes)
  const autorNuevo = page.getByText("Autor nuevo: completá sus datos");
  if (await autorNuevo.isVisible()) {
    await page.getByRole("radio", { name: "Masculino" }).check();
    await page.getByRole("combobox", { name: "País" }).first().fill("Argentina");
  }
  const editorialNueva = page.getByText("Editorial nueva: completá sus datos");
  if (await editorialNueva.isVisible()) {
    await page.getByRole("combobox", { name: "País" }).last().fill("Argentina");
  }
  // Los géneros sugeridos (de la lista fija) ya vienen elegidos
  await expect(page.getByRole("group", { name: "Géneros" }).getByRole("button", { name: "Cuentos" })).toBeVisible();
  await shot(page, info, "03-formulario-desde-foto");

  // Sin ubicación no deja guardar y explica por qué
  await page.getByRole("button", { name: "Guardar libro" }).click();
  await expect(page.getByRole("alert")).toContainText("Ubicación");
  await shot(page, info, "04-errores");

  await page.getByRole("radio", { name: new RegExp(`Living ${info.project.name}`) }).check();
  await page.getByRole("radio", { name: /Estante 2/ }).check();
  await page.getByRole("button", { name: "Guardar libro" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`El Aleph (${info.project.name})`);
  await expect(page.getByText("Libro guardado")).toBeVisible();
  await expect(page.getByText("Estante 2", { exact: true })).toBeVisible();
  await expect(page.getByText(/Estante 2 de 4, contando desde abajo/)).toBeVisible();
  await shot(page, info, "05-ficha");

  const despues = await contar(request);
  expect(despues.libros).toBe(antes.libros + 1);
  const libros = await (await request.get("/api/libros")).json();
  const guardado = libros.find((l) => l.titulo === `El Aleph (${info.project.name})`);
  expect(guardado).toMatchObject({ paginas: 146, ubicacion: { estante: 2, biblioteca: `Living ${info.project.name}` } });
  expect(guardado.autores.map((a) => a.nombre)).toEqual(["Jorge Luis Borges"]);
  expect(guardado.generos.map((g) => g.descripcion)).toContain("Cuentos");

  // Recargar una ruta profunda funciona (fallback de nginx a index.html)
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`El Aleph (${info.project.name})`);
});

test("buscar, ver dónde está y moverlo de estante", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: /Buscar libros/ }).fill(`aleph ${info.project.name}`);
  const resultado = page.getByRole("link", { name: new RegExp(`El Aleph \\(${info.project.name}\\)`) });
  await expect(resultado).toContainText(`Living ${info.project.name}`);
  await expect(resultado).toContainText("Estante 2");
  await shot(page, info, "06-busqueda");
  await resultado.click();

  await page.getByRole("button", { name: "Cambiar de estante" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("radio", { name: /Estante 4/ }).check();
  await dialogo.getByRole("button", { name: "Mover acá" }).click();
  await expect(page.getByText(`Movido a Living ${info.project.name} · Estante 4`)).toBeVisible();
  await expect(page.getByText(/Estante 4 de 4: el de arriba de todo/)).toBeVisible();

  await page.getByRole("link", { name: "Ver el estante" }).click();
  await expect(page.getByRole("heading", { name: "Estante 4" })).toBeVisible();
  await shot(page, info, "07-biblioteca");
  await page.goto("/estantes");
  await shot(page, info, "08-estantes");
});

test("navegación por teclado: saltar al contenido y buscar", async ({ page }, info) => {
  test.skip(info.project.name === "celular", "teclado físico: solo escritorio");
  await page.goto("/estantes");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#contenido")).toBeFocused();
  // Buscador del encabezado: la lupa se abre en un campo con el foco
  await page.getByRole("button", { name: "Buscar un libro" }).click();
  const buscar = page.getByRole("textbox", { name: "Buscar un libro" });
  await expect(buscar).toBeFocused();
  await buscar.fill("borges");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?q=borges/);
  await expect(page.getByRole("link", { name: /El Aleph/ }).first()).toBeVisible();
});

test("sin scroll horizontal en ninguna pantalla", async ({ page, request }) => {
  const [libro] = await (await request.get("/api/libros")).json();
  const [biblioteca] = await (await request.get("/api/bibliotecas")).json();
  for (const ruta of ["/", "/perfiles", "/actividad", "/estadisticas", "/agregar", "/estantes", `/estantes/${biblioteca.idBiblioteca}`, `/libros/${libro.idLibro}`, `/libros/${libro.idLibro}/editar`]) {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    const { scroll, ancho } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, ancho: document.documentElement.clientWidth }));
    expect(scroll, `desborde horizontal en ${ruta}`).toBeLessThanOrEqual(ancho);
  }
});
