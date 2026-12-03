import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Rutas relativas: el frontend y la API comparten origen (nginx en Docker,
// proxy de Vite en desarrollo). VITE_API_BASE_URL queda como escape opcional.
const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

const CATALOGOS = ["Autor", "Editorial", "Genero", "Pais"];

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl, timeout: 20000 }),
  tagTypes: ["Libro", "Biblioteca", ...CATALOGOS, "Config", "AnalisisFoto"],
  endpoints: (b) => ({
    getLibros:      b.query({ query: () => "/api/libros", providesTags: ["Libro"] }),
    getBibliotecas: b.query({ query: () => "/api/bibliotecas", providesTags: ["Biblioteca"] }),
    getAutores:     b.query({ query: () => "/api/autores", providesTags: ["Autor"] }),
    getEditoriales: b.query({ query: () => "/api/editoriales", providesTags: ["Editorial"] }),
    getGeneros:     b.query({ query: () => "/api/generos", providesTags: ["Genero"] }),
    getPaises:      b.query({ query: () => "/api/paises", providesTags: ["Pais"] }),
    getConfig:      b.query({ query: () => "/api/config", providesTags: ["Config"] }),

    // Historial de fotos analizadas: retomar una carga sin volver a pagar la IA
    getAnalisisRecientes: b.query({ query: () => "/api/libros/analisis-foto", providesTags: ["AnalisisFoto"] }),
    retomarAnalisis: b.query({ query: (id) => `/api/libros/analisis-foto/${id}`, keepUnusedDataFor: 0 }),
    borrarAnalisis: b.mutation({
      query: (id) => ({ url: `/api/libros/analisis-foto/${id}`, method: "DELETE" }),
      invalidatesTags: ["AnalisisFoto"],
    }),

    // Guardar un libro puede crear autores/editoriales/géneros/países nuevos
    crearLibro: b.mutation({
      query: (body) => ({ url: "/api/libros", method: "POST", body }),
      invalidatesTags: ["Libro", "Biblioteca", ...CATALOGOS],
    }),
    actualizarLibro: b.mutation({
      query: ({ id, body }) => ({ url: `/api/libros/${id}`, method: "PUT", body }),
      invalidatesTags: ["Libro", "Biblioteca", ...CATALOGOS],
    }),
    moverLibro: b.mutation({
      query: ({ id, ubicacionId }) => ({ url: `/api/libros/${id}/ubicacion`, method: "PATCH", body: { ubicacionId } }),
      invalidatesTags: ["Libro", "Biblioteca"],
    }),
    borrarLibro: b.mutation({
      query: (id) => ({ url: `/api/libros/${id}`, method: "DELETE" }),
      invalidatesTags: ["Libro", "Biblioteca"],
    }),

    crearBiblioteca: b.mutation({
      query: (body) => ({ url: "/api/bibliotecas", method: "POST", body }),
      invalidatesTags: ["Biblioteca"],
    }),
    actualizarBiblioteca: b.mutation({
      query: ({ id, body }) => ({ url: `/api/bibliotecas/${id}`, method: "PUT", body }),
      invalidatesTags: ["Biblioteca", "Libro"],
    }),
    borrarBiblioteca: b.mutation({
      query: (id) => ({ url: `/api/bibliotecas/${id}`, method: "DELETE" }),
      invalidatesTags: ["Biblioteca"],
    }),
  }),
});

export const {
  useGetLibrosQuery, useGetBibliotecasQuery, useGetAutoresQuery, useGetEditorialesQuery,
  useGetGenerosQuery, useGetPaisesQuery, useGetConfigQuery,
  useGetAnalisisRecientesQuery, useLazyRetomarAnalisisQuery, useBorrarAnalisisMutation,
  useCrearLibroMutation, useActualizarLibroMutation, useMoverLibroMutation, useBorrarLibroMutation,
  useCrearBibliotecaMutation, useActualizarBibliotecaMutation, useBorrarBibliotecaMutation,
} = api;
