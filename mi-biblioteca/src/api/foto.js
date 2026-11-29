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

/** POST multipart. No escribe nada en la base: devuelve un borrador. */
export async function analizarFoto(file, { signal } = {}) {
  const body = new FormData();
  body.append("foto", file, file.name || "foto.jpg");
  const base = import.meta.env.VITE_API_BASE_URL ?? "";
  let res;
  try {
    res = await fetch(`${base}/api/libros/analisis-foto`, { method: "POST", body, signal });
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
