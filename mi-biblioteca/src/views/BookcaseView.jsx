import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Collapse, Grid, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import { useBorrarBibliotecaMutation, useGetBibliotecasQuery, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import BibliotecaDialog from "../components/BibliotecaDialog";
import BookcaseDiagram from "../components/BookcaseDiagram";
import BookListItem from "../components/BookListItem";
import ConfirmDialog from "../components/ConfirmDialog";
import ShelfRow from "../components/ShelfRow";
import { entrada, pulso } from "../components/motion";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { compareText, plural } from "../domain/text";
import { deLaParte, groupByShelf, parteTexto, posicionTexto } from "../domain/location";
import { conGrilla, esColumnaSimple, ordenLectura, tipoDe } from "../domain/muebles";
import { estaAfuera } from "../domain/estado";
import { loadListasAbiertas, saveListasAbiertas } from "../domain/storage";

export default function BookcaseView() {
  const { id } = useParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const bibliotecas = useGetBibliotecasQuery();
  const libros = useGetLibrosQuery();
  const [editando, setEditando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [borrar, borrarState] = useBorrarBibliotecaMutation();
  const porEstante = useMemo(() => groupByShelf(libros.data), [libros.data]);
  const biblioteca = bibliotecas.data?.find((b) => String(b.idBiblioteca) === id);
  const [activo, setActivo] = useState(null);
  // Al entrar se ve solo el estante dibujado; la lista de cada estante se despliega a pedido
  const [abiertas, setAbiertas] = useState(loadListasAbiertas);
  const alternarLista = (idUbicacion) => {
    const siguientes = abiertas.includes(idUbicacion) ? abiertas.filter((x) => x !== idUbicacion) : [...abiertas, idUbicacion];
    setAbiertas(siguientes);
    saveListasAbiertas(siguientes);
  };

  // /estantes/3#estante-2 → lleva al estante (desde la ficha del libro)
  useEffect(() => {
    if (!hash || !biblioteca || !libros.isSuccess) return;
    const el = document.getElementById(hash.slice(1));
    if (el) {
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
      setActivo(Number(hash.replace("#estante-", "")));
    }
  }, [hash, biblioteca, libros.isSuccess]);

  if (bibliotecas.isLoading || libros.isLoading) return <Loading />;
  if (bibliotecas.isError) return <ErrorState error={toApiError(bibliotecas.error)} onRetry={bibliotecas.refetch} />;
  if (libros.isError) return <ErrorState error={toApiError(libros.error)} onRetry={libros.refetch} />;
  if (!biblioteca) {
    return <EmptyState title="Esta biblioteca no existe" action={<Button component={RouterLink} to="/estantes" variant="contained">Ver estantes</Button>} />;
  }

  const t = tipoDe(biblioteca);
  const estantes = ordenLectura(conGrilla(biblioteca.estantes));
  const columna = esColumnaSimple(estantes);
  const varias = estantes.length > 1;
  const irA = (s) => {
    const el = document.getElementById(`estante-${s.estante}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.focus({ preventScroll: true });
    setActivo(s.estante);
  };
  const activoId = biblioteca.estantes.find((s) => s.estante === activo)?.idUbicacion;

  return (
    <Stack spacing={3}>
      <Box>
        <Button startIcon={<ArrowBackIcon />} component={RouterLink} to="/estantes" sx={{ ml: -1.5 }}>Estantes</Button>
      </Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 2, flexWrap: "wrap" }}>
        <Box>
          <Typography variant="h1" sx={{ wordBreak: "break-word" }}>{biblioteca.nombre}</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {varias ? `${plural(biblioteca.estantes.length, t.parte, t.partes)} · ` : `${t.descripcion} · `}{plural(biblioteca.cantidadLibros, "libro")}
            {biblioteca.cantidadFuera > 0 ? ` · ${biblioteca.cantidadFuera} fuera del estante` : ""}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button startIcon={<EditOutlinedIcon />} onClick={() => setEditando(true)}>Editar</Button>
          <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={() => setBorrando(true)}>Eliminar</Button>
        </Stack>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ position: { md: "sticky" }, top: { md: 92 }, maxWidth: { xs: 260, md: "none" }, mx: { xs: "auto", md: 0 }, ...entrada(1) }}>
            <BookcaseDiagram biblioteca={biblioteca} booksByShelf={porEstante} highlightId={activoId} onSelect={varias ? irA : undefined} size="lg" />
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1, textAlign: "center" }}>
              {varias && <>Tocá {t.femenino ? "una" : "un"} {t.parte} para ir a sus libros. {t.femenino ? "La" : "El"} 1 es {t.femenino ? "la" : "el"} de abajo{columna ? "" : " a la izquierda"}.<br /></>}
              Tocá un {biblioteca.tipo === "MESA" || biblioteca.tipo === "PILA" ? "libro" : "lomo"} para ver el libro.
            </Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            {estantes.map((s) => {
              const lista = [...(porEstante[s.idUbicacion] ?? [])].sort((a, b) => compareText(a.titulo, b.titulo));
              const fuera = lista.filter(estaAfuera).length;
              return (
                <Box component="section" key={s.idUbicacion} id={`estante-${s.estante}`} tabIndex={-1} aria-labelledby={`t-estante-${s.estante}`} sx={{ scrollMarginTop: 96, outline: "none" }}>
                  <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, borderBottom: "4px solid", borderColor: activo === s.estante ? "primary.main" : biblioteca.color ?? "madera.main", pb: 0.75, mb: 1.5, transition: "border-color .4s" }}>
                    <Typography id={`t-estante-${s.estante}`} variant="h3" component="h2">
                      {parteTexto(s) ?? "Los libros"}
                    </Typography>
                    <Typography color="text.secondary">
                      {ubicacionCorta(s, biblioteca, columna, estantes.length)}
                      {plural(lista.length - fuera, "libro")}{fuera > 0 ? ` · ${fuera} fuera del estante` : ""}
                    </Typography>
                  </Box>
                  {/* El estante al que se llegó (desde la ficha o tocándolo en el mueble) late para ubicarlo */}
                  <Box sx={{ mb: 1.5, borderRadius: "8px 8px 4px 4px", ...(activo === s.estante ? pulso : {}) }}>
                    <ShelfRow deDonde={parteTexto(s) ? deLaParte(s) : `de ${biblioteca.nombre}`} libros={lista} tipo={biblioteca.tipo} color={biblioteca.color} colorEstante={s.color} />
                  </Box>
                  {lista.length ? (
                    <ListaPlegable
                      id={`lista-estante-${s.estante}`}
                      abierta={abiertas.includes(s.idUbicacion)}
                      onToggle={() => alternarLista(s.idUbicacion)}
                      cantidad={lista.length}
                    >
                      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, pt: 1, display: "grid", gap: 1, gridTemplateColumns: "minmax(0, 1fr)" }}>
                        {lista.map((l) => <li key={l.idLibro}><BookListItem libro={l} showLocation={false} /></li>)}
                      </Box>
                    </ListaPlegable>
                  ) : (
                    <Typography color="text.secondary" sx={{ py: 1 }}>
                      Vacío. <Button size="small" component={RouterLink} to="/agregar" startIcon={<AddIcon />}>Agregar un libro</Button>
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Grid>
      </Grid>

      <BibliotecaDialog open={editando} biblioteca={biblioteca} onClose={() => setEditando(false)} />
      <ConfirmDialog
        open={borrando}
        title={`¿Eliminar «${biblioteca.nombre}»?`}
        confirmLabel="Eliminar"
        danger
        busy={borrarState.isLoading}
        error={borrarState.isError ? toApiError(borrarState.error) : null}
        onConfirm={async () => {
          try {
            await borrar(biblioteca.idBiblioteca).unwrap();
            navigate("/estantes", { replace: true });
          } catch {
            // se muestra en el diálogo
          }
        }}
        onClose={() => { setBorrando(false); borrarState.reset(); }}
      >
        {biblioteca.cantidadLibros > 0
          ? `Tiene ${plural(biblioteca.cantidadLibros, "libro")}: primero hay que moverlos a otro lugar.`
          : varias ? `Se borra con sus ${t.partes} vací${t.femenino ? "a" : "o"}s.` : "Se borra (está vacío)."}
      </ConfirmDialog>
    </Stack>
  );
}

/** Debajo del estante dibujado: la lista de texto de sus libros, plegada hasta que se pide. */
function ListaPlegable({ id, abierta, onToggle, cantidad, children }) {
  return (
    <Box>
      <Button
        size="small"
        onClick={onToggle}
        aria-expanded={abierta}
        aria-controls={id}
        startIcon={<FormatListBulletedIcon />}
        endIcon={<ExpandMoreIcon sx={{ transition: "transform .25s", transform: abierta ? "rotate(180deg)" : "none" }} />}
        sx={{ ml: -0.5 }}
      >
        {abierta ? "Ocultar la lista" : `Ver en lista (${plural(cantidad, "libro")})`}
      </Button>
      <Collapse in={abierta} id={id}>
        {children}
      </Collapse>
    </Box>
  );
}

/** «arriba · », «abajo · » en una columna; «arriba de todo, a la izquierda · » en otras formas. */
function ubicacionCorta(s, biblioteca, columna, total) {
  if (total <= 1) return "";
  if (columna) return s.estante === total ? "arriba · " : s.estante === 1 ? "abajo · " : "";
  const p = posicionTexto(s, biblioteca);
  return p ? `${p[0].toLowerCase()}${p.slice(1)} · ` : "";
}
