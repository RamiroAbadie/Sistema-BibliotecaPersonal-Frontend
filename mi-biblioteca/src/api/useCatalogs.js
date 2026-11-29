import {
  useGetAutoresQuery, useGetBibliotecasQuery, useGetEditorialesQuery, useGetGenerosQuery, useGetPaisesQuery,
} from "./api";
import { toApiError } from "./errors";

// ── Catálogos para el formulario ─────────────────────────────────────────────

export function useCatalogs() {
  const autores = useGetAutoresQuery();
  const editoriales = useGetEditorialesQuery();
  const generos = useGetGenerosQuery();
  const paises = useGetPaisesQuery();
  const bibliotecas = useGetBibliotecasQuery();
  const all = [autores, editoriales, generos, paises, bibliotecas];
  const failed = all.find((q) => q.isError);
  return {
    isLoading: all.some((q) => q.isLoading),
    error: failed ? toApiError(failed.error) : null,
    refetch: () => all.forEach((q) => q.isError && q.refetch()),
    data: {
      autores: autores.data ?? [], editoriales: editoriales.data ?? [], generos: generos.data ?? [],
      paises: paises.data ?? [], bibliotecas: bibliotecas.data ?? [],
    },
  };
}
