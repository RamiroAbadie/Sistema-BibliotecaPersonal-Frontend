// Normaliza errores de RTK Query / fetch al formato ApiError del backend:
// { status, code, message, fieldErrors }

const SIN_CONEXION =
  "No se pudo conectar con el servidor. Revisá que estés en la red de la casa y volvé a intentar.";

export function toApiError(error) {
  if (!error) return null;
  if (error.name === "AbortError") return { status: 0, code: "CANCELADO", message: "Cancelado" };

  // RTK Query: { status: number | "FETCH_ERROR" | "TIMEOUT_ERROR" | "PARSING_ERROR", data }
  const status = error.status;
  if (status === "FETCH_ERROR" || error instanceof TypeError) {
    return { status: 0, code: "SIN_CONEXION", message: SIN_CONEXION };
  }
  if (status === "TIMEOUT_ERROR") {
    return { status: 0, code: "TIEMPO_AGOTADO", message: "El servidor tardó demasiado en responder. Volvé a intentar." };
  }
  const data = error.data;
  if (data && typeof data === "object" && data.message) {
    return { status: data.status ?? status, code: data.code ?? "ERROR", message: data.message, fieldErrors: data.fieldErrors };
  }
  if (status === 413) {
    return { status, code: "FOTO_DEMASIADO_GRANDE", message: "La foto es demasiado grande. Probá con una de menor tamaño." };
  }
  if (status === 502 || status === 503 || status === 504) {
    return { status, code: "SERVIDOR_NO_DISPONIBLE", message: "El servidor no está disponible en este momento. Volvé a intentar en unos segundos." };
  }
  return { status: typeof status === "number" ? status : 0, code: "ERROR", message: "Ocurrió un error inesperado. Volvé a intentar." };
}
