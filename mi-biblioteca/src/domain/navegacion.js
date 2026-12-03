/** Solo rutas internas de la app (nada de //otro-sitio, ni volver al selector). */
export function destinoSeguro(volver) {
  if (!volver || !volver.startsWith("/") || volver.startsWith("//") || volver.startsWith("/\\") || volver.startsWith("/perfiles")) return "/";
  return volver;
}

/** /perfiles?volver=<la ruta actual>: después de elegir perfil se retoma donde estaba. */
export function selectorPara({ pathname, search = "", hash = "" }) {
  const actual = `${pathname}${search}${hash}`;
  return actual === "/" || pathname.startsWith("/perfiles") ? "/perfiles" : `/perfiles?volver=${encodeURIComponent(actual)}`;
}
