// Comodidades por dispositivo (no datos de la biblioteca): el perfil activo,
// el borrador en curso y el último estante usado. El storage puede no estar
// disponible (modo privado, bloqueado): todo va en try/catch y la app funciona
// igual sin él.

const PERFIL_KEY = "biblioteca.perfil.v1";
const DRAFT_KEY = "biblioteca.borrador.v1";
const LAST_SHELF_KEY = "biblioteca.ultimoEstante";

// ── Perfil activo ────────────────────────────────────────────────────────────
// En sessionStorage: sobrevive a una recarga de la pestaña, pero cada pestaña
// (y cada vez que se vuelve a abrir el navegador) pregunta quién la usa.

export function loadPerfil() {
  try {
    const p = JSON.parse(sessionStorage.getItem(PERFIL_KEY));
    return Number.isInteger(p?.idUsuario) && typeof p.nombre === "string" ? p : null;
  } catch {
    return null;
  }
}

export function savePerfil(perfil) {
  try {
    if (perfil) sessionStorage.setItem(PERFIL_KEY, JSON.stringify(perfil));
    else sessionStorage.removeItem(PERFIL_KEY);
  } catch {
    // sin storage: el perfil vive solo en memoria
  }
}

// ── Borrador del alta ────────────────────────────────────────────────────────
// Uno por perfil: si otra persona toma el dispositivo, no continúa (ni guarda
// a su nombre) el libro que estaba cargando la anterior.

const draftKey = (idPerfil) => `${DRAFT_KEY}.${idPerfil ?? "sin-perfil"}`;

export function loadDraft(idPerfil) {
  try {
    const raw = sessionStorage.getItem(draftKey(idPerfil));
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d?.form && d.clientRequestId ? d : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft, idPerfil) {
  try {
    if (draft) sessionStorage.setItem(draftKey(idPerfil), JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey(idPerfil));
  } catch {
    // sin storage: el borrador vive solo en memoria
  }
}

export function loadLastShelf() {
  try {
    const v = localStorage.getItem(LAST_SHELF_KEY);
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

export function saveLastShelf(idUbicacion) {
  try {
    if (idUbicacion != null) localStorage.setItem(LAST_SHELF_KEY, String(idUbicacion));
  } catch {
    // ignorar
  }
}

// ── Opciones de impresión de etiquetas QR ────────────────────────────────────
// Por dispositivo: dependen de la impresora y el papel que haya a mano.

const ETIQUETAS_KEY = "biblioteca.etiquetas.v1";

export function loadOpcionesEtiquetas() {
  try {
    const o = JSON.parse(localStorage.getItem(ETIQUETAS_KEY));
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
}

export function saveOpcionesEtiquetas(opciones) {
  try {
    localStorage.setItem(ETIQUETAS_KEY, JSON.stringify(opciones));
  } catch {
    // ignorar
  }
}

// ── Listas abiertas en la vista de un mueble ─────────────────────────────────
// Al entrar se ve solo el estante dibujado; la lista de texto se despliega a
// pedido. Las que se abrieron siguen abiertas al volver de la ficha de un libro
// (en sessionStorage: por pestaña, se olvidan al cerrar el navegador).

const LISTAS_KEY = "biblioteca.listasAbiertas.v1";

export function loadListasAbiertas() {
  try {
    const v = JSON.parse(sessionStorage.getItem(LISTAS_KEY));
    return Array.isArray(v) ? v.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

export function saveListasAbiertas(ids) {
  try {
    sessionStorage.setItem(LISTAS_KEY, JSON.stringify(ids));
  } catch {
    // sin storage: se recuerdan solo mientras dura la pantalla
  }
}
