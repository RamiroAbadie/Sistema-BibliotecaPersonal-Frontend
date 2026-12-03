import { useDeferredValue, useMemo, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import {
  Box, Button, IconButton, InputAdornment, Link, MenuItem, Stack, TextField, Typography, useMediaQuery,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { useGetBibliotecasQuery, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import BookListItem from "../components/BookListItem";
import { entrada } from "../components/motion";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { compareText, matchesQuery, plural } from "../domain/text";
import { autoresTexto } from "../domain/bookForm";
import { estaAfuera } from "../domain/estado";

const PAGE = 40;
const ORDENES = {
  titulo: { label: "Título (A–Z)", fn: (a, b) => compareText(a.titulo, b.titulo) },
  // Los libros sin autor van al final
  autor: { label: "Autor (A–Z)", fn: (a, b) => (!a.autores.length - !b.autores.length) || compareText(a.autores[0]?.nombre, b.autores[0]?.nombre) || compareText(a.titulo, b.titulo) },
  recientes: { label: "Agregados recientemente", fn: (a, b) => b.idLibro - a.idLibro },
};

// Estado físico: en su estante o afuera (leyendo o fuera del estante)
const ESTADOS = {
  "": { label: "Todos", fn: () => true },
  "en-estante": { label: "En su estante", fn: (l) => !estaAfuera(l) },
  afuera: { label: "Fuera del estante", fn: estaAfuera },
};

function searchableText(l) {
  // Incluye a quién lo tiene: «luli» encuentra lo que está leyendo Luli
  return [l.titulo, autoresTexto(l), ...l.editoriales.map((e) => e.nombre), ...l.generos.map((g) => g.descripcion), l.tenedor?.nombre].join(" ");
}

export default function HomeView() {
  const desktop = useMediaQuery((t) => t.breakpoints.up("md"));
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const bibliotecaId = params.get("biblioteca") ?? "";
  const genero = params.get("genero") ?? "";
  const estado = ESTADOS[params.get("estado")] ? params.get("estado") : "";
  const orden = ORDENES[params.get("orden")] ? params.get("orden") : "titulo";
  const [visibles, setVisibles] = useState(PAGE);
  const deferredQ = useDeferredValue(q);

  const libros = useGetLibrosQuery();
  const bibliotecas = useGetBibliotecasQuery();

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
    setVisibles(PAGE);
  };

  const generos = useMemo(() => {
    const set = new Set((libros.data ?? []).flatMap((l) => l.generos.map((g) => g.descripcion)));
    return [...set].sort(compareText);
  }, [libros.data]);

  const resultados = useMemo(() => {
    const lista = (libros.data ?? []).filter((l) =>
      matchesQuery(searchableText(l), deferredQ)
      && (!bibliotecaId || String(l.ubicacion?.idBiblioteca) === bibliotecaId)
      && (!genero || l.generos.some((g) => g.descripcion === genero))
      && ESTADOS[estado].fn(l));
    return lista.sort(ORDENES[orden].fn);
  }, [libros.data, deferredQ, bibliotecaId, genero, estado, orden]);

  const total = libros.data?.length ?? 0;
  const afuera = useMemo(() => (libros.data ?? []).filter(estaAfuera).length, [libros.data]);
  const hayFiltros = Boolean(q || bibliotecaId || genero || estado);

  return (
    <Stack spacing={{ xs: 2.5, md: 3 }}>
      <Box>
        <Typography variant="h1">¿Qué libro buscás?</Typography>
        {libros.isSuccess && bibliotecas.isSuccess && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {plural(total, "libro")} en {plural(bibliotecas.data.length, "biblioteca")}
            {afuera > 0 && (
              <>
                {" · "}
                <Link component="button" type="button" onClick={() => setParam("estado", "afuera")} sx={{ verticalAlign: "baseline", fontWeight: 700 }}>
                  {afuera} fuera del estante
                </Link>
              </>
            )}
          </Typography>
        )}
      </Box>

      <Box component="form" role="search" onSubmit={(e) => e.preventDefault()}>
        <TextField
          id="buscar"
          value={q}
          onChange={(e) => setParam("q", e.target.value)}
          autoFocus={desktop}
          type="search"
          placeholder="Título, autor, editorial, género o quién lo tiene"
          slotProps={{
            htmlInput: { enterKeyHint: "search", autoComplete: "off", "aria-label": "Buscar libros por título, autor, editorial, género o quién lo tiene" },
            input: {
              sx: { fontSize: 18, borderRadius: 999, pl: 1, "& input": { py: 1.75, fontSize: 18 } },
              startAdornment: <InputAdornment position="start"><SearchIcon aria-hidden /></InputAdornment>,
              endAdornment: q && (
                <InputAdornment position="end">
                  <IconButton aria-label="Borrar búsqueda" onClick={() => setParam("q", "")} edge="end"><CloseIcon /></IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
        <TextField
          select size="small" label="Biblioteca" value={bibliotecaId}
          onChange={(e) => setParam("biblioteca", e.target.value)}
          sx={{ minWidth: 160, flex: { xs: "1 1 40%", sm: "0 0 auto" } }}
        >
          <MenuItem value="">Todas</MenuItem>
          {(bibliotecas.data ?? []).map((b) => <MenuItem key={b.idBiblioteca} value={String(b.idBiblioteca)}>{b.nombre}</MenuItem>)}
        </TextField>
        <TextField
          select size="small" label="Género" value={genero}
          onChange={(e) => setParam("genero", e.target.value)}
          sx={{ minWidth: 160, flex: { xs: "1 1 40%", sm: "0 0 auto" } }}
        >
          <MenuItem value="">Todos</MenuItem>
          {generos.map((g) => <MenuItem key={g} value={g}>{g}</MenuItem>)}
        </TextField>
        <TextField
          select size="small" label="Estado" value={estado}
          onChange={(e) => setParam("estado", e.target.value)}
          sx={{ minWidth: 170, flex: { xs: "1 1 40%", sm: "0 0 auto" } }}
        >
          {Object.entries(ESTADOS).map(([k, v]) => <MenuItem key={k || "todos"} value={k}>{v.label}</MenuItem>)}
        </TextField>
        <TextField
          select size="small" label="Ordenar por" value={orden}
          onChange={(e) => setParam("orden", e.target.value === "titulo" ? "" : e.target.value)}
          sx={{ minWidth: 200, flex: { xs: "1 1 100%", sm: "0 0 auto" } }}
        >
          {Object.entries(ORDENES).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
        {hayFiltros && (
          <Button onClick={() => { setParams({}, { replace: true }); setVisibles(PAGE); }} sx={{ alignSelf: "center" }}>
            Limpiar filtros
          </Button>
        )}
      </Stack>

      {libros.isLoading ? (
        <Loading label="Cargando tus libros…" />
      ) : libros.isError ? (
        <ErrorState error={toApiError(libros.error)} onRetry={libros.refetch} title="No se pudieron cargar los libros" />
      ) : total === 0 ? (
        <EmptyState
          icon={<MenuBookOutlinedIcon />}
          title="Tu biblioteca está vacía"
          action={<Button component={RouterLink} to="/agregar" variant="contained" startIcon={<AddIcon />}>Agregar el primer libro</Button>}
        >
          Cargá tus libros con una foto de la tapa o a mano, y anotá en qué estante está cada uno.
        </EmptyState>
      ) : resultados.length === 0 ? (
        <EmptyState icon={<SearchOffIcon />} title="No encontramos libros con esa búsqueda">
          Probá con otra palabra o con parte del título. {bibliotecaId || genero || estado ? "También podés limpiar los filtros." : ""}
        </EmptyState>
      ) : (
        <Box component="section" aria-labelledby="resultados-titulo">
          <Typography id="resultados-titulo" variant="body2" color="text.secondary" sx={{ mb: 1.5 }} aria-live="polite">
            {hayFiltros ? `${plural(resultados.length, "resultado")} de ${total}` : plural(total, "libro")}
          </Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
            {/* Los primeros entran escalonados (también los que aparecen al filtrar); el resto, al scrollear */}
            {resultados.slice(0, visibles).map((l, i) => (
              <Box component="li" key={l.idLibro} sx={i < 10 ? entrada(i, 0.36) : undefined}><BookListItem libro={l} /></Box>
            ))}
          </Box>
          {resultados.length > visibles && (
            <Box sx={{ textAlign: "center", mt: 2 }}>
              <Button variant="outlined" onClick={() => setVisibles((v) => v + PAGE)}>
                Mostrar más ({resultados.length - visibles} restantes)
              </Button>
            </Box>
          )}
        </Box>
      )}
    </Stack>
  );
}
