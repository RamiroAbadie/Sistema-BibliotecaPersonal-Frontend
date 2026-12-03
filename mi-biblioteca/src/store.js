import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { api } from "./api/api";
import { persistirPerfil, sesionReducer } from "./sesion";

export function makeStore(preloadedState) {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer, sesion: sesionReducer },
    middleware: (getDefault) => getDefault().concat(api.middleware, persistirPerfil),
    preloadedState,
  });
}

export const store = makeStore();

// Al volver a la pestaña o recuperar la conexión, RTK Query vuelve a pedir lo
// que se está mostrando: los cambios hechos desde otro dispositivo aparecen solos.
setupListeners(store.dispatch);
