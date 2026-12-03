import { createSlice } from "@reduxjs/toolkit";
import { loadPerfil, savePerfil } from "./domain/storage";

// ── Quién está usando la biblioteca ──────────────────────────────────────────
// El perfil activo va en cada operación que registra actividad (header
// X-Perfil-Id, ver api.js). Cambiar de perfil borra la caché de la API para no
// mostrarle a una persona datos que se pidieron como otra.

const sesionSlice = createSlice({
  name: "sesion",
  initialState: () => ({ perfil: loadPerfil(), aviso: null }),
  reducers: {
    perfilElegido(state, { payload }) {
      state.perfil = { idUsuario: payload.idUsuario, nombre: payload.nombre, avatar: payload.avatar ?? null };
      state.aviso = null;
    },
    /** Sin perfil (cambiar de perfil, o el perfil ya no existe: aviso explica por qué). */
    perfilCerrado(state, { payload }) {
      state.perfil = null;
      state.aviso = payload ?? null;
    },
  },
});

export const { perfilElegido, perfilCerrado } = sesionSlice.actions;
export const sesionReducer = sesionSlice.reducer;
export const selectPerfil = (state) => state.sesion.perfil;
export const selectAvisoSesion = (state) => state.sesion.aviso;

/** Persiste el perfil en la pestaña cada vez que cambia. */
export const persistirPerfil = (store) => (next) => (action) => {
  const result = next(action);
  if (perfilElegido.match(action) || perfilCerrado.match(action)) savePerfil(store.getState().sesion.perfil);
  return result;
};
