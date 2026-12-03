// ── Avatares de los perfiles ─────────────────────────────────────────────────
// Cada perfil se distingue por tres cosas a la vez: color de tela, ícono y
// nombre (nunca solo por el color). Las claves las asigna el backend
// (PerfilesInicializador.AVATARES); una clave desconocida o vacía elige uno
// estable a partir del ID.

export const AVATARES = {
  sol:      { fondo: "#946419", tinta: "#FFF8EA" },
  hoja:     { fondo: "#2E6B3A", tinta: "#F2FBEF" },
  luna:     { fondo: "#2F4A6B", tinta: "#EEF3FA" },
  flor:     { fondo: "#8C2F2B", tinta: "#FFF1EE" },
  barco:    { fondo: "#1F6470", tinta: "#EAF8F9" },
  taza:     { fondo: "#7A4B2A", tinta: "#FFF3E8" },
  nota:     { fondo: "#5B3A5E", tinta: "#F8EEF9" },
  estrella: { fondo: "#24584A", tinta: "#EAF6F1" },
  arbol:    { fondo: "#4B5E2A", tinta: "#F4F8EA" },
  pluma:    { fondo: "#4A5560", tinta: "#F0F3F6" },
  ancla:    { fondo: "#9A3D5B", tinta: "#FFF0F4" },
  gato:     { fondo: "#3E3A6B", tinta: "#F0EFFA" },
};

const CLAVES = Object.keys(AVATARES);

export function avatarDe(perfil) {
  const clave = AVATARES[perfil?.avatar] ? perfil.avatar : CLAVES[Math.abs(Number(perfil?.idUsuario) || 0) % CLAVES.length];
  return { clave, ...AVATARES[clave] };
}

export function inicial(nombre) {
  return (String(nombre ?? "").trim()[0] ?? "?").toLocaleUpperCase("es");
}
