import { toApiError } from "./errors";

const MAX_LADO = 2048;
const CALIDAD = 0.85;
const FORMATOS_OK = ["image/jpeg", "image/png", "image/webp"];

/**
 * Achica la foto en el celular antes de subirla (una foto de 12 MP pesa
 * 4-8 MB; para leer una tapa alcanza con ~2000 px). Respeta la orientación
 * EXIF. Si el navegador no puede decodificarla (p. ej. HEIC en Chrome) se manda
 * la original y el backend responde con un mensaje claro.
 */
export async function prepararFoto(file) {
  if (typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height));
    if (escala === 1 && file.size < 1.5 * 1024 * 1024 && FORMATOS_OK.includes(file.type)) {
      bitmap.close?.();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", CALIDAD));
    return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

const base = () => import.meta.env.VITE_API_BASE_URL ?? "";

/** URL de la foto de un análisis del historial. */
export const urlFotoAnalisis = (id) => `${base()}/api/libros/analisis-foto/${id}/foto`;

/** URL de una foto de la cola cuyo análisis falló. */
export const urlFotoFallida = (id) => `${base()}/api/libros/analisis-foto/fallidos/${id}/foto`;

/** Trae una foto del historial como archivo (para volver a analizarla). */
export async function descargarFoto(url) {
  let res;
  try {
    res = await fetch(url);
  } catch (e) {
    throw toApiError(e);
  }
  if (!res.ok) throw toApiError({ status: res.status, data: null });
  const blob = await res.blob();
  return new File([blob], "foto", { type: blob.type || "image/jpeg" });
}

/**
 * POST multipart. No crea libros: devuelve un borrador (y el servidor guarda
 * la foto en el historial). Si esa misma foto ya estaba analizada, el servidor
 * no vuelve a llamar a la IA (reutilizado: true), salvo con forzar.
 */
export async function analizarFoto(file, { signal, forzar = false } = {}) {
  return subir(`/api/libros/analisis-foto${forzar ? "?forzar=true" : ""}`, file, signal);
}

/**
 * Suma la foto a la cola del servidor y vuelve enseguida, sin esperar a la IA:
 * { estado: "EN_COLA" | "EN_CURSO" | "YA_ANALIZADA", analisisId }. El análisis
 * sigue en el servidor aunque se cierre la pestaña y aparece en el historial.
 */
export async function encolarFoto(file) {
  return subir("/api/libros/analisis-foto/cola", file);
}

async function subir(ruta, file, signal) {
  const body = new FormData();
  body.append("foto", file, file.name || "foto.jpg");
  let res;
  try {
    res = await fetch(`${base()}${ruta}`, { method: "POST", body, signal });
  } catch (e) {
    throw toApiError(e);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    // nginx puede responder 413/502 en HTML
  }
  if (!res.ok) throw toApiError({ status: res.status, data });
  return data;
}
