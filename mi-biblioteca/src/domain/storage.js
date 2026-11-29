// Comodidades por dispositivo (no datos de la biblioteca): el borrador en curso
// y el último estante usado. El storage puede no estar disponible (modo
// privado, bloqueado): todo va en try/catch y la app funciona igual sin él.

const DRAFT_KEY = "biblioteca.borrador.v1";
const LAST_SHELF_KEY = "biblioteca.ultimoEstante";

export function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d?.form && d.clientRequestId ? d : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft) {
  try {
    if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(DRAFT_KEY);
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
