import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { SHOTS, comoPerfil, otraPersona, perfilPorNombre, shot } from "./apoyo";

// Recorridos con los cuatro perfiles de la casa. Requiere el stack de prueba
// levantado con PERFILES=Ramiro,Luli,Alejandro,Teresa (ver README).
// Cada proyecto (celular / escritorio) usa sus propias bibliotecas y libros.

test.describe.configure({ mode: "serial" });

// ── Datos por API ────────────────────────────────────────────────────────────

async function ok(res) {
  if (!res.ok()) throw new Error(`${res.url()} → ${res.status()} ${await res.text()}`);
  return res.status() === 204 ? null : res.json();
}

async function biblioteca(request, nombre, cantidadEstantes) {
  const existentes = await ok(await request.get("/api/bibliotecas"));
  return existentes.find((b) => b.nombre === nombre)
    ?? ok(await request.post("/api/bibliotecas", { data: { nombre, cantidadEstantes } }));
}

const estanteN = (b, n) => b.estantes.find((s) => s.estante === n).idUbicacion;

async function referencias(request) {
  const [autores, editoriales, generos] = await Promise.all(["autores", "editoriales", "generos"].map((r) => request.get(`/api/${r}`).then(ok)));
  const cortazar = autores.find((a) => a.nombre === "Julio Cortázar");
  const editorial = editoriales.find((e) => e.nombre === "Editorial Familia");
  return {
    autores: [cortazar ? { idAutor: cortazar.idAutor } : { nombre: "Julio Cortázar", sexo: "M", paisNombre: "Argentina" }],
    editoriales: [editorial ? { idEditorial: editorial.idEditorial } : { nombre: "Editorial Familia", paisNombre: "Argentina" }],
    generos: [{ idGenero: generos.find((g) => g.descripcion === "Novela").idGenero }],
  };
}

/** Crea el libro (o lo encuentra) a nombre de un perfil. */
async function libro(request, idPerfil, titulo, ubicacionId, paginas = 600) {
  const libros = await ok(await request.get("/api/libros"));
  const ya = libros.find((l) => l.titulo === titulo);
  if (ya) return ya;
  return ok(await request.post("/api/libros", {
    headers: { "X-Perfil-Id": String(idPerfil) },
    data: { titulo, paginas, ubicacionId, sinAutor: false, ...(await referencias(request)) },
  }));
}

const getLibro = async (request, id) => (await ok(await request.get("/api/libros"))).find((l) => l.idLibro === id);
const eventos = async (request, id) => ok(await request.get(`/api/libros/${id}/eventos`));

// ── Selector de perfiles ─────────────────────────────────────────────────────

test("selector: un enlace directo pide perfil y se retoma después de elegir", async ({ page, request }, info) => {
  const casa = await biblioteca(request, `Casa ${info.project.name}`, 4);
  await page.goto(`/estantes/${casa.idBiblioteca}`);
  await expect(page).toHaveURL(/\/perfiles\?volver=/);
  await expect(page.getByRole("heading", { name: "¿Quién está usando la biblioteca?" })).toBeVisible();
  const perfiles = page.getByRole("list", { name: "Perfiles" }).getByRole("button");
  await expect(perfiles).toHaveText([/Ramiro/, /Luli/, /Alejandro/, /Teresa/]);
  await page.waitForLoadState("networkidle");
  await shot(page, info, "f01-selector");

  // Con teclado también: el foco es visible y Enter elige
  await page.getByRole("button", { name: "Alejandro" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/estantes/${casa.idBiblioteca}$`));
  const activo = page.getByRole("button", { name: "Usando la biblioteca como Alejandro. Cambiar de perfil" });
  await expect(activo).toBeVisible();

  // Recargar conserva el perfil (sesión de la pestaña)
  await page.reload();
  await expect(activo).toBeVisible();

  // Cambiar de perfil vuelve al selector
  await activo.click();
  await expect(page.getByRole("heading", { name: "¿Quién está usando la biblioteca?" })).toBeVisible();
  await page.getByRole("button", { name: "Teresa" }).click();
  await expect(page.getByRole("button", { name: /como Teresa/ })).toBeVisible();
});

// ── El recorrido de la casa ──────────────────────────────────────────────────

test("Ramiro lo mueve, Luli lo saca, Alejandro lo encuentra y Teresa lo devuelve", async ({ page, request, browser }, info) => {
  const P = info.project.name;
  const casa = await biblioteca(request, `Casa ${P}`, 4);
  const ramiro = await comoPerfil(page, "Ramiro");
  const rayuela = await libro(request, ramiro.idUsuario, `Rayuela ${P}`, estanteN(casa, 2));

  // Ramiro: del estante 2 al 4
  await page.goto(`/libros/${rayuela.idLibro}`);
  await page.getByRole("button", { name: "Cambiar de estante" }).click();
  const mover = page.getByRole("dialog");
  await mover.getByRole("radio", { name: /Estante 4/ }).check();
  await mover.getByRole("button", { name: "Mover acá" }).click();
  await expect(page.getByText(`Movido a Casa ${P} · Estante 4`)).toBeVisible();

  // Luli: lo encuentra en el estante 4 (vista del mueble) y lo saca desde el lomo
  const luli = await otraPersona(browser, info, "Luli");
  await luli.page.goto(`/estantes/${casa.idBiblioteca}`);
  const lomo = luli.page.getByRole("list", { name: "Lomos del estante 4" }).getByRole("button", { name: new RegExp(`^Rayuela ${P}`) });
  await lomo.scrollIntoViewIfNeeded();
  await shot(luli.page, info, "f02-estante");
  await lomo.click();
  const tarjeta = luli.page.getByRole("dialog", { name: `Rayuela ${P}` });
  await expect(tarjeta).toContainText(`Casa ${P}`);
  await tarjeta.getByRole("button", { name: "Lo estoy leyendo" }).click();
  await expect(tarjeta).toBeHidden();
  // El lomo queda como hueco: el libro no está
  await expect(lomo).toHaveAccessibleName(/Lo estás leyendo vos/);

  // Alejandro: lo busca y ve quién lo tiene y qué pasó
  const alejandro = await otraPersona(browser, info, "Alejandro");
  await alejandro.page.goto("/");
  await alejandro.page.getByRole("searchbox", { name: /Buscar libros/ }).fill(`rayuela ${P}`);
  const resultado = alejandro.page.getByRole("link", { name: new RegExp(`Rayuela ${P}`) });
  await expect(resultado).toContainText("Lo está leyendo Luli");
  await expect(resultado).toContainText(`Casa ${P}`);
  await shot(alejandro.page, info, "f03-busqueda-afuera");
  await resultado.click();
  await expect(alejandro.page.getByText("Lo está leyendo Luli", { exact: true })).toBeVisible();
  await expect(alejandro.page.getByText(`Estante habitual: Casa ${P}, estante 4`)).toBeVisible();
  const historial = alejandro.page.getByRole("region", { name: "Historial" });
  await expect(historial).toContainText(`Luli sacó Rayuela ${P} para leerlo`);
  await historial.getByRole("button", { name: /Ver todo el historial/ }).click();
  await expect(historial).toContainText(`Ramiro movió Rayuela ${P} del estante 2 al estante 4`);
  await shot(alejandro.page, info, "f04-ficha-afuera");
  await alejandro.page.goto("/actividad");
  await expect(alejandro.page.getByRole("region", { name: /Fuera del estante/ })).toContainText(`Rayuela ${P}`);
  await expect(alejandro.page.getByRole("list", { name: /movimiento/ })).toContainText(`Luli sacó Rayuela ${P} para leerlo`);
  await shot(alejandro.page, info, "f05-actividad");

  // Teresa: lo devuelve a su estante habitual
  const teresa = await otraPersona(browser, info, "Teresa");
  await teresa.page.goto(`/libros/${rayuela.idLibro}`);
  await teresa.page.getByRole("button", { name: "Devolver al estante" }).click();
  const devolver = teresa.page.getByRole("dialog", { name: `Devolver «Rayuela ${P}» al estante` });
  await expect(devolver.getByRole("radio", { name: /A su estante habitual/ })).toBeChecked();
  await teresa.page.waitForTimeout(400); // fin del fundido del diálogo
  await shot(teresa.page, info, "f06-devolver");
  await devolver.getByRole("button", { name: "Devolver" }).click();
  await expect(teresa.page.getByText(`Devuelto a Casa ${P} · Estante 4`)).toBeVisible();
  await expect(teresa.page.getByRole("button", { name: "Lo estoy leyendo" })).toBeVisible();

  const hechos = (await eventos(request, rayuela.idLibro)).map((e) => `${e.tipo}:${e.actor?.nombre}`);
  expect(hechos.slice(0, 3)).toEqual(["DEVUELTO:Teresa", "LEYENDO:Luli", "MOVIDO:Ramiro"]);
  expect(await getLibro(request, rayuela.idLibro)).toMatchObject({ estado: "EN_ESTANTE", tenedor: null, ubicacion: { estante: 4 } });

  // Ramiro, que tenía la ficha abierta, la ve al día al volver a la pestaña
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("region", { name: "Historial" })).toContainText(`Teresa devolvió Rayuela ${P}`);

  for (const p of [luli, alejandro, teresa]) await p.context.close();
});

test("fuera del estante con otro responsable y devolución a otro estante", async ({ page, request, browser }, info) => {
  const P = info.project.name;
  const casa = await biblioteca(request, `Casa ${P}`, 4);
  const ramiro = await comoPerfil(page, "Ramiro");
  const lib = await libro(request, ramiro.idUsuario, `Ficciones ${P}`, estanteN(casa, 3), 210);

  await page.goto(`/libros/${lib.idLibro}`);
  await page.getByRole("button", { name: "Fuera del estante" }).click();
  const sacar = page.getByRole("dialog", { name: `Sacar «Ficciones ${P}» del estante` });
  await sacar.getByRole("radio", { name: /Alejandro/ }).check();
  await sacar.getByRole("button", { name: "Sacar del estante" }).click();
  await expect(page.getByText("Anotado: fuera del estante, lo tiene Alejandro")).toBeVisible();
  await expect(page.getByText("Fuera del estante · lo tiene Alejandro")).toBeVisible();

  const teresa = await otraPersona(browser, info, "Teresa");
  await teresa.page.goto(`/libros/${lib.idLibro}`);
  await teresa.page.getByRole("button", { name: "Devolver al estante" }).click();
  const devolver = teresa.page.getByRole("dialog");
  await devolver.getByRole("radio", { name: /Quedó en otro estante/ }).check();
  await devolver.getByRole("radio", { name: new RegExp(`^Casa ${P}`) }).check();
  await devolver.getByRole("radio", { name: /Estante 1/ }).check();
  await devolver.getByRole("button", { name: "Devolver" }).click();
  await expect(teresa.page.getByText(`Devuelto a Casa ${P} · Estante 1`)).toBeVisible();
  await expect(teresa.page.getByRole("region", { name: "Historial" })).toContainText(`Teresa devolvió Ficciones ${P} a Casa ${P} · estante 1 (lo tenía Alejandro)`);

  expect(await getLibro(request, lib.idLibro)).toMatchObject({ estado: "EN_ESTANTE", ubicacion: { estante: 1 } });
  await teresa.context.close();
});

test("Luli lo termina y deja comentarios; Ramiro los lee antes de empezarlo", async ({ page, request, browser }, info) => {
  const P = info.project.name;
  const casa = await biblioteca(request, `Lecturas ${P}`, 2);
  const ramiro = await comoPerfil(page, "Ramiro");
  const lib = await libro(request, ramiro.idUsuario, `Octaedro ${P}`, estanteN(casa, 1), 160);

  // Luli lo lee y, al devolverlo, anota que lo terminó
  const luli = await otraPersona(browser, info, "Luli");
  await luli.page.goto(`/libros/${lib.idLibro}`);
  await luli.page.getByRole("button", { name: "Lo estoy leyendo" }).click();
  await expect(luli.page.getByText("Lo estás leyendo vos")).toBeVisible();
  await luli.page.getByRole("button", { name: "Devolver al estante" }).click();
  const devolver = luli.page.getByRole("dialog");
  await devolver.getByRole("checkbox", { name: /Lo terminé de leer/ }).check();
  await devolver.getByRole("button", { name: "Devolver" }).click();
  await expect(luli.page.getByText(/anotado como leído/)).toBeVisible();
  await expect(luli.page.getByRole("region", { name: "Quién lo leyó" })).toContainText("Luli (vos)");

  // Deja un comentario para la casa y otro que cuenta la trama
  const comentariosLuli = luli.page.getByRole("region", { name: "Comentarios" });
  const campo = comentariosLuli.getByRole("textbox", { name: "Dejá un comentario para la casa" });
  await campo.fill("Leelo de a un cuento por noche.");
  await comentariosLuli.getByRole("button", { name: "Publicar" }).click();
  await expect(comentariosLuli.getByRole("list", { name: "Comentarios de la casa" })).toContainText("Leelo de a un cuento por noche.");
  await expect(campo).toHaveValue("");
  await campo.fill("En «Casa tomada» nunca se sabe quién toma la casa.");
  await comentariosLuli.getByRole("checkbox", { name: /Cuenta partes de la trama/ }).check();
  await comentariosLuli.getByRole("button", { name: "Publicar" }).click();
  await expect(comentariosLuli.getByRole("listitem")).toHaveCount(2);
  await comentariosLuli.scrollIntoViewIfNeeded();
  await shot(luli.page, info, "f07-comentarios-luli");

  // Ramiro, antes de empezarlo: ve quién lo leyó y los comentarios, con el spoiler tapado
  await page.goto(`/libros/${lib.idLibro}`);
  const lectores = page.getByRole("region", { name: "Quién lo leyó" });
  await expect(lectores).toContainText("Luli");
  const comentarios = page.getByRole("region", { name: "Comentarios" });
  await expect(comentarios).toContainText("Leelo de a un cuento por noche.");
  await expect(comentarios).not.toContainText("nunca se sabe");
  await expect(comentarios.getByRole("button", { name: "Editar mi comentario" })).toHaveCount(0);
  await lectores.scrollIntoViewIfNeeded();
  await shot(page, info, "f08-comentarios-ramiro");
  await comentarios.getByRole("button", { name: "Mostrar igual" }).click();
  await expect(comentarios).toContainText("nunca se sabe quién toma la casa");

  // Ramiro también lo marca: queda en la actividad de la casa
  await lectores.getByRole("button", { name: "Ya lo leí" }).click();
  await expect(lectores).toContainText("Ramiro (vos)");
  expect((await getLibro(request, lib.idLibro)).lectores.map((l) => l.nombre)).toEqual(["Ramiro", "Luli"]);
  await page.goto("/actividad");
  const actividad = page.getByRole("list", { name: /movimiento/ });
  await expect(actividad).toContainText(`Ramiro terminó de leer Octaedro ${P}`);
  await expect(actividad).toContainText(`Luli terminó de leer Octaedro ${P}`);

  await luli.context.close();
});

test("dos personas lo sacan a la vez: solo una lo consigue", async ({ page, request }, info) => {
  const P = info.project.name;
  const casa = await biblioteca(request, `Casa ${P}`, 4);
  const [ramiro, luli, alejandro] = await Promise.all(["Ramiro", "Luli", "Alejandro"].map((n) => perfilPorNombre(request, n)));
  const lib = await libro(request, ramiro.idUsuario, `Bestiario ${P}`, estanteN(casa, 1), 160);

  // Por API, exactamente al mismo tiempo
  const salida = (perfil, clave) => request.post(`/api/libros/${lib.idLibro}/salida`, {
    headers: { "X-Perfil-Id": String(perfil.idUsuario) }, data: { modo: "LEYENDO", clientRequestId: `${clave}-${P}-${Date.now()}` },
  });
  const respuestas = await Promise.all([salida(luli, "luli"), salida(alejandro, "ale")]);
  expect(respuestas.map((r) => r.status()).sort()).toEqual([200, 409]);
  const ganador = (await getLibro(request, lib.idLibro)).tenedor.nombre;
  expect((await eventos(request, lib.idLibro)).filter((e) => e.tipo === "LEYENDO")).toHaveLength(1);

  // En la app: con la ficha desactualizada, el pedido se rechaza y la ficha se pone al día
  await request.post(`/api/libros/${lib.idLibro}/devolucion`, { headers: { "X-Perfil-Id": String(ramiro.idUsuario) }, data: {} }).then(ok);
  await comoPerfil(page, "Ramiro");
  await page.goto(`/libros/${lib.idLibro}`);
  await expect(page.getByRole("button", { name: "Lo estoy leyendo" })).toBeVisible();
  await ok(await salida(luli, "luli2"));
  await page.getByRole("button", { name: "Lo estoy leyendo" }).click();
  await expect(page.getByRole("alert")).toContainText(`ya no está en el estante. Lo está leyendo Luli`);
  await expect(page.getByText("Lo está leyendo Luli", { exact: true })).toBeVisible();
  await shot(page, info, "f07-conflicto");
  expect(ganador).toMatch(/Luli|Alejandro/);
});

// ── Exploración visual ───────────────────────────────────────────────────────

test("estante lleno: todos los libros se encuentran", async ({ page, request }, info) => {
  const P = info.project.name;
  const lleno = await biblioteca(request, `Pasillo ${P}`, 2);
  const ramiro = await comoPerfil(page, "Ramiro");
  const titulos = Array.from({ length: 42 }, (_, i) => `Tomo ${String(i + 1).padStart(2, "0")} ${P}`);
  for (const [i, t] of titulos.entries()) await libro(request, ramiro.idUsuario, t, estanteN(lleno, 1), 40 + i * 30);

  await page.goto(`/estantes/${lleno.idBiblioteca}`);
  const fila = page.getByRole("list", { name: "Lomos del estante 1" });
  await expect(fila.getByRole("listitem")).toHaveCount(42);
  // Al entrar se ve solo el estante dibujado: la lista de texto está plegada
  const verLista = page.getByRole("button", { name: "Ver en lista (42 libros)" });
  await expect(verLista).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: new RegExp(titulos[0]) })).toBeHidden();
  await shot(page, info, "f08-estante-lleno");
  // El último lomo se alcanza (la fila se desliza) y se puede abrir
  const ultimo = fila.getByRole("button", { name: new RegExp(`^${titulos.at(-1)}`) });
  await ultimo.scrollIntoViewIfNeeded();
  await ultimo.click();
  await page.getByRole("dialog", { name: titulos.at(-1) }).getByRole("link", { name: "Abrir ficha" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(titulos.at(-1));
  await page.waitForTimeout(700); // termina la animación de salida del estante
  await shot(page, info, "f09-ficha-con-paginas");
  // Y en texto, desplegando la lista del estante
  await page.goBack();
  await verLista.click();
  await expect(page.getByRole("button", { name: "Ocultar la lista" })).toHaveAttribute("aria-expanded", "true");
  for (const t of [titulos[0], titulos[20], titulos.at(-1)]) {
    await expect(page.getByRole("link", { name: new RegExp(t) })).toBeAttached();
  }
  await expect(page.getByRole("link", { name: new RegExp(titulos[0]) })).toBeVisible();
  // Abierta, sigue abierta al volver de la ficha de un libro
  await page.getByRole("link", { name: new RegExp(titulos[0]) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(titulos[0]);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Ocultar la lista" })).toBeVisible();
});

test("ordenar un estante como está en la realidad, sin ubicar a todos", async ({ page, request }, info) => {
  const P = `· orden ${Date.now().toString(36).slice(-4)} ${info.project.name}`; // propios de esta corrida: libro() reutiliza por título
  const casa = await biblioteca(request, `Ordenada ${P}`, 2);
  const ramiro = await comoPerfil(page, "Ramiro");
  const libros = {};
  for (const t of ["Rayuela", "Ficciones", "Pedro Páramo", "Bestiario"]) {
    libros[t] = await libro(request, ramiro.idUsuario, `${t} ${P}`, estanteN(casa, 1));
  }
  const lomos = () => page.getByRole("list", { name: "Lomos del estante 1" }).getByRole("button");
  const titulosDeLomos = () => lomos().evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label").split(",")[0]));

  await page.goto(`/estantes/${casa.idBiblioteca}`);
  await expect(lomos()).toHaveCount(4);
  expect(await titulosDeLomos()).toEqual([`Bestiario ${P}`, `Ficciones ${P}`, `Pedro Páramo ${P}`, `Rayuela ${P}`]);

  await page.getByRole("button", { name: "Ordenar" }).first().click();
  const dialogo = page.getByRole("dialog", { name: "Ordenar los libros del estante 1" });
  // Frente al estante: Rayuela, Ficciones, Pedro Páramo. Bestiario queda sin lugar.
  for (const t of ["Rayuela", "Ficciones", "Pedro Páramo"]) {
    await dialogo.getByRole("button", { name: `Poner «${t} ${P}» al final` }).click();
  }
  // Pedro Páramo en realidad está entre Rayuela y Ficciones: se toma y se pone en el hueco
  await dialogo.getByRole("button", { name: new RegExp(`^3\\. Pedro Páramo ${P}`) }).click();
  await shot(page, info, "o01-ordenar-tomado");
  await dialogo.getByRole("button", { name: `Poner «Pedro Páramo ${P}» a la izquierda de «Ficciones ${P}»` }).click();
  await expect(dialogo.getByRole("list", { name: "En su lugar" }).getByRole("listitem")).toHaveText([
    `1Rayuela ${P}`, `2Pedro Páramo ${P}`, `3Ficciones ${P}`,
  ]);
  await shot(page, info, "o02-ordenar-dialogo");
  await dialogo.getByRole("button", { name: "Guardar el orden (3 libros)" }).click();
  await expect(dialogo).toBeHidden();

  await expect.poll(titulosDeLomos).toEqual([`Rayuela ${P}`, `Pedro Páramo ${P}`, `Ficciones ${P}`, `Bestiario ${P}`]);
  await page.getByRole("button", { name: "Ver en lista (4 libros)" }).first().click();
  await expect(page.getByRole("heading", { name: "Sin lugar en el estante · por título" })).toBeVisible();
  await shot(page, info, "o03-estante-ordenado");

  // La ficha dice dónde buscarlo
  await page.goto(`/libros/${libros["Pedro Páramo"].idLibro}`);
  await expect(page.getByText(`2.º desde la izquierda, entre «Rayuela ${P}» y «Ficciones ${P}»`)).toBeVisible();
  await page.waitForTimeout(700); // termina la animación de entrada
  await shot(page, info, "o04-ficha-con-lugar");

  // También arrastrando los lomos en el estante dibujado (en el celular, manteniéndolo apretado)
  await page.goto(`/estantes/${casa.idBiblioteca}`);
  await expect.poll(titulosDeLomos).toEqual([`Rayuela ${P}`, `Pedro Páramo ${P}`, `Ficciones ${P}`, `Bestiario ${P}`]);
  const lomo = (t) => page.getByRole("list", { name: "Lomos del estante 1" }).getByRole("button", { name: new RegExp(`^${t} ${P}`) });
  // En el celular, que no quede debajo de la barra de navegación de abajo
  await page.getByRole("list", { name: "Lomos del estante 1" }).evaluate((el) => el.scrollIntoView({ block: "center" }));
  // Bestiario, sin lugar, va entre Rayuela y Pedro Páramo
  const pedro = await lomo("Pedro Páramo").boundingBox();
  await arrastrar(page, info, lomo("Bestiario"), { x: pedro.x + 3, y: pedro.y + pedro.height / 2 }, async () => {
    await expect(page.getByText("sin lugar →")).toBeVisible();
    // Solo lo visible: la captura de página completa cambia el tamaño de la ventana en pleno arrastre
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-o05-arrastrando.png` });
  });
  await expect.poll(titulosDeLomos).toEqual([`Rayuela ${P}`, `Bestiario ${P}`, `Pedro Páramo ${P}`, `Ficciones ${P}`]);
  await expect.poll(async () => (await getLibro(request, libros.Bestiario.idLibro)).posicion).toBe(2);
  // El lomo arrastrado no abrió su tarjeta
  await expect(page.getByRole("dialog")).toBeHidden();
  // Ficciones, más allá del sujetalibros (al final de la fila): queda sin lugar
  const fila = await page.getByRole("list", { name: "Lomos del estante 1" }).boundingBox();
  await arrastrar(page, info, lomo("Ficciones"), { x: fila.x + fila.width - 60, y: fila.y + fila.height / 2 });
  await expect.poll(async () => (await getLibro(request, libros.Ficciones.idLibro)).posicion).toBeNull();
  expect((await getLibro(request, libros.Rayuela.idLibro)).posicion).toBe(1);
  expect(await titulosDeLomos()).toEqual([`Rayuela ${P}`, `Bestiario ${P}`, `Pedro Páramo ${P}`, `Ficciones ${P}`]);
  await shot(page, info, "o06-despues-de-arrastrar");
  // Un toque corto sigue abriendo la tarjeta del libro
  await lomo("Pedro Páramo").click();
  await expect(page.getByRole("dialog", { name: `Pedro Páramo ${P}` })).toBeVisible();
  await page.keyboard.press("Escape");

  // Tandas: un espacio entre Bestiario y Pedro Páramo, desde la tarjeta del lomo
  await lomo("Bestiario").click();
  await page.getByRole("dialog", { name: `Bestiario ${P}` }).getByRole("button", { name: "Espacio a la derecha" }).click();
  await expect.poll(async () => (await getLibro(request, libros["Pedro Páramo"].idLibro)).espacioAntes).toBe(true);
  const espacio = page.getByRole("list", { name: "Lomos del estante 1" }).getByRole("button", { name: "Espacio entre tandas" });
  await expect(espacio).toHaveCount(1);
  await shot(page, info, "o07-con-tandas");

  // Desde la ficha, «Ver el estante» lleva hasta el libro y lo marca
  await page.goto(`/libros/${libros["Pedro Páramo"].idLibro}`);
  await expect(page.getByText(`3.º desde la izquierda, en la 2.ª tanda, a la derecha de «Bestiario ${P}»`)).toBeVisible();
  await page.getByRole("link", { name: "Ver el estante" }).click();
  await expect(page).toHaveURL(new RegExp(`\\?libro=${libros["Pedro Páramo"].idLibro}#estante-1$`));
  await expect(page.getByRole("status")).toContainText(`«Pedro Páramo ${P}» está acá: 3.º desde la izquierda, en la 2.ª tanda`);
  await expect(page.locator('[aria-current="true"]').getByRole("button")).toHaveAccessibleName(new RegExp(`^Pedro Páramo ${P}`));
  await expect(lomo("Pedro Páramo")).toBeInViewport();
  await page.waitForTimeout(1200);
  await shot(page, info, "o08-libro-marcado");
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByRole("status")).toBeHidden();

  // El espacio se arrastra como un lomo: más allá del sujetalibros, se quita
  await page.getByRole("list", { name: "Lomos del estante 1" }).evaluate((el) => el.scrollIntoView({ block: "center" }));
  const filaFin = await page.getByRole("list", { name: "Lomos del estante 1" }).boundingBox();
  await arrastrar(page, info, espacio, { x: filaFin.x + filaFin.width - 40, y: filaFin.y + filaFin.height / 2 });
  await expect.poll(async () => (await getLibro(request, libros["Pedro Páramo"].idLibro)).espacioAntes).toBe(false);
  await expect(espacio).toHaveCount(0);

  // Mudado a otro estante, pierde su lugar; en el de antes los demás siguen en orden
  await ok(await request.patch(`/api/libros/${libros.Rayuela.idLibro}/ubicacion`, {
    headers: { "X-Perfil-Id": String(ramiro.idUsuario) }, data: { ubicacionId: estanteN(casa, 2) },
  }));
  expect((await getLibro(request, libros.Rayuela.idLibro)).posicion).toBeNull();
  await page.goto(`/estantes/${casa.idBiblioteca}`);
  await expect.poll(titulosDeLomos).toEqual([`Bestiario ${P}`, `Pedro Páramo ${P}`, `Ficciones ${P}`]);
});

test("ordenar una pila sin orden arrastrando un libro dentro de ella", async ({ page, request }, info) => {
  const P = `· pila ${Date.now().toString(36).slice(-4)} ${info.project.name}`;
  const pila = await ok(await request.post("/api/bibliotecas", { data: { nombre: `Pila ${P}`, tipo: "PILA", cantidadEstantes: 1 } }));
  const ramiro = await comoPerfil(page, "Ramiro");
  const ids = {};
  for (const t of ["Abajo", "Medio", "Arriba"]) ids[t] = (await libro(request, ramiro.idUsuario, `${t} ${P}`, estanteN(pila, 1), 300)).idLibro;
  // Sin orden todavía: se ve por título, de abajo hacia arriba (Abajo, Arriba, Medio)

  await page.goto(`/estantes/${pila.idBiblioteca}`);
  const filaPila = page.getByRole("list", { name: /^Libros de/ });
  // Con la lista abierta la página se desliza: como en el celular de verdad, el dedo
  // que sube no tiene que llevarse la página (si no, el libro nunca pasa a los de arriba)
  await page.getByRole("button", { name: /Ver en lista/ }).click();
  await filaPila.evaluate((el) => el.scrollIntoView({ block: "center" }));
  if (info.project.use.hasTouch) expect(await page.evaluate(() => document.scrollingElement.scrollTop)).toBeGreaterThan(0);
  const scrollAntes = await page.evaluate(() => document.scrollingElement.scrollTop);
  const libroDe = (t) => filaPila.getByRole("button", { name: new RegExp(`^${t} ${P}`) });
  // Medio, que está arriba de todo, en realidad va abajo de todo: con eso la pila toma el orden que se ve
  const abajo = await libroDe("Abajo").boundingBox();
  await arrastrar(page, info, libroDe("Medio"), { x: abajo.x + abajo.width / 2, y: abajo.y + abajo.height + 4 }, async () => {
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-o09-arrastrando-en-pila.png` });
  }, { temblor: true });
  expect(await page.evaluate(() => document.scrollingElement.scrollTop)).toBe(scrollAntes);
  await expect.poll(async () => (await getLibro(request, ids.Medio)).posicion).toBe(1);
  expect((await getLibro(request, ids.Abajo)).posicion).toBe(2);
  expect((await getLibro(request, ids.Arriba)).posicion).toBe(3);
  await expect(page.getByText("Una pila · 3 libros")).toBeVisible();
  await shot(page, info, "o10-pila-ordenada");
  await expect(page.getByRole("dialog")).toBeHidden();
});

/**
 * Arrastra un lomo hasta un punto: con el mouse en escritorio; en el celular,
 * con toques reales (mantener apretado, mover y soltar).
 */
async function arrastrar(page, info, origen, destino, antesDeSoltar, { temblor = false } = {}) {
  const a = await origen.boundingBox();
  const desde = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  const pasos = 14;
  const punto = (i) => ({ x: desde.x + ((destino.x - desde.x) * i) / pasos, y: desde.y + ((destino.y - desde.y) * i) / pasos });
  if (info.project.use.hasTouch) {
    const cdp = await page.context().newCDPSession(page);
    const toque = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
    await toque("touchStart", desde);
    // mantenerlo apretado (un dedo de verdad tiembla un poco)
    if (temblor) for (const dy of [2, 4, 3]) { await page.waitForTimeout(60); await toque("touchMove", { x: desde.x, y: desde.y - dy }); }
    await page.waitForTimeout(500);
    for (let i = 1; i <= pasos; i++) { await toque("touchMove", punto(i)); await page.waitForTimeout(16); }
    await antesDeSoltar?.();
    await toque("touchEnd");
    await cdp.detach();
  } else {
    await page.mouse.move(desde.x, desde.y);
    await page.mouse.down();
    for (let i = 1; i <= pasos; i++) { const p = punto(i); await page.mouse.move(p.x, p.y); }
    await antesDeSoltar?.();
    await page.mouse.up();
  }
}

test("ficha de un libro sin páginas: grosor neutro", async ({ page, request }, info) => {
  const contenedor = process.env.E2E_DB_CONTAINER;
  test.skip(!contenedor, "definí E2E_DB_CONTAINER (p. ej. biblioteca-e2e-db-1) para preparar un libro sin páginas");
  const P = info.project.name;
  const casa = await biblioteca(request, `Casa ${P}`, 4);
  const ramiro = await comoPerfil(page, "Ramiro");
  const lib = await libro(request, ramiro.idUsuario, `Sin páginas ${P}`, estanteN(casa, 2), 100);
  // La API exige páginas; los libros viejos de la base pueden no tenerlas
  execFileSync("docker", ["exec", contenedor, "sh", "-c",
    `mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" -e "UPDATE libro SET paginas = NULL WHERE id_libro = ${Number(lib.idLibro)}"`]);
  await page.goto(`/libros/${lib.idLibro}`);
  await expect(page.getByText("Sin cargar")).toBeVisible();
  await page.waitForTimeout(300);
  await shot(page, info, "f10-ficha-sin-paginas");
});

test("con movimiento reducido no hay animaciones que esperar", async ({ page, request }, info) => {
  const P = info.project.name;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await comoPerfil(page, "Ramiro");
  const casa = await biblioteca(request, `Casa ${P}`, 4);
  await page.goto(`/estantes/${casa.idBiblioteca}`);
  const lomo = page.getByRole("list", { name: "Lomos del estante 4" }).getByRole("button").first();
  await lomo.click();
  await page.getByRole("link", { name: "Abrir ficha" }).click();
  const duracion = await page.locator(".libro3d").first().evaluate((el) => getComputedStyle(el).animationDuration);
  expect(parseFloat(duracion)).toBeLessThan(0.01);
  await page.getByRole("region", { name: "Historial" }).getByRole("button", { name: /Ver todo el historial/ }).click();
  await shot(page, info, "f11-movimiento-reducido");
});

// ── Cargas ───────────────────────────────────────────────────────────────────

test("carga manual a nombre del perfil activo", async ({ page, request }, info) => {
  const P = info.project.name;
  await biblioteca(request, `Casa ${P}`, 4); // que exista donde ubicarlo
  await comoPerfil(page, "Luli");
  await page.goto("/agregar");
  await page.getByRole("button", { name: /Cargar manualmente/ }).click();
  await page.getByLabel("Título").fill(`Manual ${P}`);
  await page.getByRole("checkbox", { name: /Sin autor/ }).check();
  await page.getByRole("combobox", { name: "Editoriales" }).fill("Editorial Familia");
  await page.getByRole("combobox", { name: "Editoriales" }).press("Enter");
  if (await page.getByText("Editorial nueva: completá sus datos").isVisible()) {
    await page.getByRole("combobox", { name: "País" }).last().fill("Argentina");
  }
  await page.getByLabel("Páginas").fill("320");
  await page.getByRole("combobox", { name: "Géneros" }).fill("Novela");
  await page.getByRole("option", { name: "Novela", exact: true }).click();
  await page.getByRole("radio", { name: new RegExp(`Casa ${P}`) }).check();
  await page.getByRole("radio", { name: /Estante 3/ }).check();
  await page.getByRole("button", { name: "Guardar libro" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Manual ${P}`);
  await expect(page.getByRole("region", { name: "Historial" })).toContainText(`Luli agregó Manual ${P}`);
});
