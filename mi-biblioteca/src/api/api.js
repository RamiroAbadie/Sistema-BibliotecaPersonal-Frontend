import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { perfilCerrado } from "../sesion";

// Rutas relativas: el frontend y la API comparten origen (nginx en Docker,
// proxy de Vite en desarrollo). VITE_API_BASE_URL queda como escape opcional.
const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

const CATALOGOS = ["Autor", "Editorial", "Genero", "Pais"];
// Todo lo que cambia cuando un libro se mueve, sale o vuelve
const FISICO = ["Libro", "Biblioteca", "Actividad"];

const rawBaseQuery = fetchBaseQuery({
  baseUrl,
  timeout: 20000,
  // Quién hace cada operación: el perfil elegido al entrar. El backend lo
  // valida en todo lo que registra actividad.
  prepareHeaders: (headers, { getState }) => {
    const perfil = getState().sesion?.perfil;
    if (perfil) headers.set("X-Perfil-Id", String(perfil.idUsuario));
    return headers;
  },
});

/** Si el servidor dice que el perfil activo ya no existe, se vuelve al selector con un aviso. */
const baseQuery = async (args, apiCtx, extra) => {
  const result = await rawBaseQuery(args, apiCtx, extra);
  if (result.error?.data?.code === "PERFIL_INEXISTENTE") {
    const nombre = apiCtx.getState().sesion?.perfil?.nombre;
    apiCtx.dispatch(perfilCerrado(nombre
      ? `El perfil «${nombre}» ya no existe. Elegí quién está usando la biblioteca.`
      : "Ese perfil ya no existe. Elegí quién está usando la biblioteca."));
  }
  return result;
};

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  // Al volver a la pestaña o recuperar la red se actualiza lo que está en pantalla
  refetchOnFocus: true,
  refetchOnReconnect: true,
  tagTypes: ["Libro", "Biblioteca", ...CATALOGOS, "Config", "AnalisisFoto", "Perfil", "Actividad", "Sello", "Etiqueta", "Comentario"],
  endpoints: (b) => ({
    getPerfiles:    b.query({ query: () => "/api/perfiles", providesTags: ["Perfil"] }),
    getLibros:      b.query({ query: () => "/api/libros", providesTags: ["Libro"] }),
    getBibliotecas: b.query({ query: () => "/api/bibliotecas", providesTags: ["Biblioteca"] }),
    getAutores:     b.query({ query: () => "/api/autores", providesTags: ["Autor"] }),
    getEditoriales: b.query({ query: () => "/api/editoriales", providesTags: ["Editorial"] }),
    getGeneros:     b.query({ query: () => "/api/generos", providesTags: ["Genero"] }),
    getPaises:      b.query({ query: () => "/api/paises", providesTags: ["Pais"] }),
    getConfig:      b.query({ query: () => "/api/config", providesTags: ["Config"] }),

    // Historial de un libro y actividad de toda la casa
    getEventosLibro: b.query({ query: (id) => `/api/libros/${id}/eventos`, providesTags: ["Actividad"] }),
    getActividad:    b.query({ query: (limite = 60) => `/api/actividad?limite=${limite}`, providesTags: ["Actividad"] }),

    // Estadísticas de toda la casa: se recalculan cuando cambia cualquier libro, lugar, catálogo o perfil
    getEstadisticas: b.query({ query: () => "/api/estadisticas", providesTags: [...FISICO, ...CATALOGOS, "Perfil"] }),

    // Historial de fotos analizadas: retomar una carga sin volver a pagar la IA
    getAnalisisRecientes: b.query({ query: () => "/api/libros/analisis-foto", providesTags: ["AnalisisFoto"] }),
    retomarAnalisis: b.query({ query: (id) => `/api/libros/analisis-foto/${id}`, keepUnusedDataFor: 0 }),
    borrarAnalisis: b.mutation({
      query: (id) => ({ url: `/api/libros/analisis-foto/${id}`, method: "DELETE" }),
      invalidatesTags: ["AnalisisFoto"],
    }),
    // Fotos de la cola que no se pudieron analizar: el servidor ya las tiene, no se vuelven a subir
    reintentarFallido: b.mutation({
      query: (id) => ({ url: `/api/libros/analisis-foto/fallidos/${id}/reintentar`, method: "POST" }),
      invalidatesTags: ["AnalisisFoto"],
    }),
    descartarFallido: b.mutation({
      query: (id) => ({ url: `/api/libros/analisis-foto/fallidos/${id}`, method: "DELETE" }),
      invalidatesTags: ["AnalisisFoto"],
    }),

    // Las mutaciones invalidan también cuando fallan (RTK Query lo hace con
    // los errores del servidor): ante un 409 se vuelve a pedir el estado real.
    // Guardar un libro puede crear autores/editoriales/géneros/países nuevos
    // Si viene de una foto, ese análisis deja de estar pendiente en la cola
    crearLibro: b.mutation({
      query: (body) => ({ url: "/api/libros", method: "POST", body }),
      invalidatesTags: [...FISICO, ...CATALOGOS, "AnalisisFoto"],
    }),
    actualizarLibro: b.mutation({
      query: ({ id, body }) => ({ url: `/api/libros/${id}`, method: "PUT", body }),
      invalidatesTags: [...FISICO, ...CATALOGOS],
    }),
    moverLibro: b.mutation({
      query: ({ id, ubicacionId, clientRequestId }) => ({ url: `/api/libros/${id}/ubicacion`, method: "PATCH", body: { ubicacionId, clientRequestId } }),
      invalidatesTags: FISICO,
    }),
    /** modo: "LEYENDO" («Lo estoy leyendo») o "FUERA" (sale del estante sin leerlo). */
    sacarLibro: b.mutation({
      query: ({ id, modo, tenedorId, clientRequestId }) => ({ url: `/api/libros/${id}/salida`, method: "POST", body: { modo, tenedorId, clientRequestId } }),
      invalidatesTags: FISICO,
    }),
    /** Sin ubicacionId vuelve a su estante habitual. terminado: quien lo tenía queda como lector. */
    devolverLibro: b.mutation({
      query: ({ id, ubicacionId, terminado, clientRequestId }) => ({ url: `/api/libros/${id}/devolucion`, method: "POST", body: { ubicacionId, terminado, clientRequestId } }),
      invalidatesTags: FISICO,
    }),

    // «Ya lo leí» del perfil activo: lo ve toda la casa (lectores del libro, actividad y números)
    marcarLeido: b.mutation({
      query: (id) => ({ url: `/api/libros/${id}/leido`, method: "PUT" }),
      onQueryStarted: reemplazarLibro,
      invalidatesTags: ["Libro", "Actividad"],
    }),
    desmarcarLeido: b.mutation({
      query: (id) => ({ url: `/api/libros/${id}/leido`, method: "DELETE" }),
      onQueryStarted: reemplazarLibro,
      invalidatesTags: ["Libro", "Actividad"],
    }),

    // Comentarios de un libro: los lee cualquiera; cada perfil edita y borra los suyos
    getComentarios: b.query({
      query: (idLibro) => `/api/libros/${idLibro}/comentarios`,
      providesTags: (_r, _e, idLibro) => [{ type: "Comentario", id: idLibro }],
    }),
    crearComentario: b.mutation({
      query: ({ idLibro, texto, spoiler, clientRequestId }) => ({ url: `/api/libros/${idLibro}/comentarios`, method: "POST", body: { texto, spoiler, clientRequestId } }),
      invalidatesTags: (_r, _e, { idLibro }) => [{ type: "Comentario", id: idLibro }],
    }),
    editarComentario: b.mutation({
      query: ({ idLibro, idComentario, texto, spoiler }) => ({ url: `/api/libros/${idLibro}/comentarios/${idComentario}`, method: "PUT", body: { texto, spoiler } }),
      invalidatesTags: (_r, _e, { idLibro }) => [{ type: "Comentario", id: idLibro }],
    }),
    borrarComentario: b.mutation({
      query: ({ idLibro, idComentario }) => ({ url: `/api/libros/${idLibro}/comentarios/${idComentario}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { idLibro }) => [{ type: "Comentario", id: idLibro }],
    }),
    borrarLibro: b.mutation({
      query: (id) => ({ url: `/api/libros/${id}`, method: "DELETE" }),
      invalidatesTags: [...FISICO, "Etiqueta"],
    }),

    crearBiblioteca: b.mutation({
      query: (body) => ({ url: "/api/bibliotecas", method: "POST", body }),
      invalidatesTags: ["Biblioteca"],
    }),
    actualizarBiblioteca: b.mutation({
      query: ({ id, body }) => ({ url: `/api/bibliotecas/${id}`, method: "PUT", body }),
      invalidatesTags: ["Biblioteca", "Libro"],
    }),
    /** El orden real de un estante (libros: IDs de izquierda a derecha); los que no van quedan sin lugar. */
    ordenarEstante: b.mutation({
      query: ({ idUbicacion, libros, espacios = [] }) => ({ url: `/api/bibliotecas/estantes/${idUbicacion}/orden`, method: "PUT", body: { libros, espacios } }),
      onQueryStarted: reemplazarLibros,
      invalidatesTags: ["Libro"],
    }),
    borrarBiblioteca: b.mutation({
      query: (id) => ({ url: `/api/bibliotecas/${id}`, method: "DELETE" }),
      invalidatesTags: ["Biblioteca"],
    }),

    // Etiquetas QR: el sello de la biblioteca y la hoja que se junta para imprimir.
    // Las operaciones de la hoja devuelven la lista completa: se guarda tal cual.
    getSello: b.query({ query: () => "/api/sello", providesTags: ["Sello"] }),
    guardarSello: b.mutation({
      query: (body) => ({ url: "/api/sello", method: "PUT", body }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled.catch(() => ({}));
        if (data) dispatch(api.util.upsertQueryData("getSello", undefined, data));
      },
    }),
    getEtiquetas: b.query({ query: () => "/api/etiquetas", providesTags: ["Etiqueta"] }),
    agregarAHoja: b.mutation({
      query: (ids) => ({ url: "/api/etiquetas/hoja", method: "POST", body: { ids } }),
      onQueryStarted: guardarEtiquetas,
    }),
    quitarDeHoja: b.mutation({
      query: (idLibro) => ({ url: `/api/etiquetas/hoja/${idLibro}`, method: "DELETE" }),
      onQueryStarted: guardarEtiquetas,
    }),
    marcarImpresas: b.mutation({
      query: (ids) => ({ url: "/api/etiquetas/impresas", method: "POST", body: { ids } }),
      onQueryStarted: guardarEtiquetas,
    }),
  }),
});

/** El libro que devolvió la operación reemplaza al de la lista en caché: se ve el cambio sin esperar la recarga. */
async function reemplazarLibro(_, { dispatch, queryFulfilled }) {
  const { data } = await queryFulfilled.catch(() => ({}));
  if (!data) return;
  dispatch(api.util.updateQueryData("getLibros", undefined, (libros) => {
    const i = libros.findIndex((l) => l.idLibro === data.idLibro);
    if (i >= 0) libros[i] = data;
  }));
}

/** Igual, para una operación que devuelve varios libros (los de un estante). */
async function reemplazarLibros(_, { dispatch, queryFulfilled }) {
  const { data } = await queryFulfilled.catch(() => ({}));
  if (!data) return;
  const nuevos = new Map(data.map((l) => [l.idLibro, l]));
  dispatch(api.util.updateQueryData("getLibros", undefined, (libros) => {
    libros.forEach((l, i) => { if (nuevos.has(l.idLibro)) libros[i] = nuevos.get(l.idLibro); });
  }));
}

/** La respuesta de la hoja es la lista completa: reemplaza la caché (si falló, se vuelve a pedir). */
async function guardarEtiquetas(_, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled;
    dispatch(api.util.upsertQueryData("getEtiquetas", undefined, data));
  } catch {
    dispatch(api.util.invalidateTags(["Etiqueta"]));
  }
}

export const {
  useGetPerfilesQuery, useGetLibrosQuery, useGetBibliotecasQuery, useGetAutoresQuery, useGetEditorialesQuery,
  useGetGenerosQuery, useGetPaisesQuery, useGetConfigQuery, useGetEventosLibroQuery, useGetActividadQuery, useGetEstadisticasQuery,
  useGetAnalisisRecientesQuery, useLazyRetomarAnalisisQuery, useBorrarAnalisisMutation,
  useReintentarFallidoMutation, useDescartarFallidoMutation,
  useCrearLibroMutation, useActualizarLibroMutation, useMoverLibroMutation, useSacarLibroMutation,
  useDevolverLibroMutation, useBorrarLibroMutation, useMarcarLeidoMutation, useDesmarcarLeidoMutation,
  useGetComentariosQuery, useCrearComentarioMutation, useEditarComentarioMutation, useBorrarComentarioMutation,
  useCrearBibliotecaMutation, useActualizarBibliotecaMutation, useBorrarBibliotecaMutation, useOrdenarEstanteMutation,
  useGetSelloQuery, useGuardarSelloMutation, useGetEtiquetasQuery,
  useAgregarAHojaMutation, useQuitarDeHojaMutation, useMarcarImpresasMutation,
} = api;
