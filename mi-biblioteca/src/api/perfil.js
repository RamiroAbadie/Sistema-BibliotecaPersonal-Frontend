import { api } from "./api";
import { perfilCerrado, perfilElegido } from "../sesion";

// Cambiar de perfil empieza de cero la caché de la API: nada de lo que se pidió
// como una persona se muestra como si fuera de otra.

export const entrarComo = (perfil) => (dispatch) => {
  dispatch(api.util.resetApiState());
  dispatch(perfilElegido(perfil));
};

export const salirDelPerfil = (aviso) => (dispatch) => {
  dispatch(perfilCerrado(aviso));
  dispatch(api.util.resetApiState());
};
