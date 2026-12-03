// Ayudas compartidas por los recorridos e2e.

export const SHOTS = process.env.SCREENSHOT_DIR ?? "test-results/screenshots";
export const shot = (page, info, name) => page.screenshot({ path: `${SHOTS}/${info.project.name}-${name}.png`, fullPage: true });

const PERFIL_KEY = "biblioteca.perfil.v1";

export async function perfilPorNombre(request, nombre) {
  const perfiles = await (await request.get("/api/perfiles")).json();
  const p = perfiles.find((x) => x.nombre === nombre);
  if (!p) throw new Error(`No existe el perfil ${nombre}: levantá el stack con PERFILES=Ramiro,Luli,Alejandro,Teresa`);
  return p;
}

/**
 * Entra a la app como un perfil sin pasar por el selector (lo guarda en la
 * sesión de la pestaña antes de que cargue la app). El selector en sí se
 * prueba en familia.spec.js.
 */
export async function comoPerfil(page, nombre) {
  const p = await perfilPorNombre(page.request, nombre);
  await page.addInitScript(([key, perfil]) => {
    if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, JSON.stringify(perfil));
  }, [PERFIL_KEY, p]);
  return p;
}

/** Otra persona, con su propio navegador (contexto aislado) y el mismo dispositivo emulado. */
export async function otraPersona(browser, info, nombre) {
  const u = info.project.use;
  const context = await browser.newContext({
    baseURL: u.baseURL, locale: u.locale, viewport: u.viewport, userAgent: u.userAgent,
    deviceScaleFactor: u.deviceScaleFactor, isMobile: u.isMobile, hasTouch: u.hasTouch,
  });
  const page = await context.newPage();
  const perfil = await comoPerfil(page, nombre);
  return { context, page, perfil };
}
