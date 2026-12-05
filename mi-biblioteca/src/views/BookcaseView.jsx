import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Box, Button, Collapse, Grid, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import ReorderIcon from "@mui/icons-material/Reorder";
import PlaceIcon from "@mui/icons-material/Place";
import { useBorrarBibliotecaMutation, useGetBibliotecasQuery, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import BibliotecaDialog from "../components/BibliotecaDialog";
import BookcaseDiagram from "../components/BookcaseDiagram";
import BookListItem from "../components/BookListItem";
import ConfirmDialog from "../components/ConfirmDialog";
import OrdenarEstanteDialog from "../components/OrdenarEstanteDialog";
import ShelfRow from "../components/ShelfRow";
import { entrada, pulso } from "../components/motion";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { plural } from "../domain/text";
import { deLaParte, groupByShelf, parteTexto, posicionTexto } from "../domain/location";
import { conGrilla, esColumnaSimple, ordenLectura, tipoDe } from "../domain/muebles";
import { estaAfuera } from "../domain/estado";
import { lugarEnEstante, separarPorLugar, suLugarTexto } from "../domain/ordenEstante";
import { loadListasAbiertas, saveListasAbiertas } from "../domain/storage";

export default function BookcaseView() {
  const { id } = useParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  // ?libro=12: el libro que se vino a buscar desde su ficha (solo si tiene su lugar en el estante)
  const [params, setParams] = useSearchParams();
  const buscadoId = Number(params.get("libro")) || null;
  const bibliotecas = useGetBibliotecasQuery();
  const libros = useGetLibrosQuery();
  const [editando, setEditando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [borrar, borrarState] = useBorrarBibliotecaMutation();
  const porEstante = useMemo(() => groupByShelf(libros.data), [libros.data]);
  const biblioteca = bibliotecas.data?.find((b) => String(b.idBiblioteca) === id);
  const [activo, setActivo] = useState(null);
  const [ordenando, setOrdenando] = useState(null); // idUbicacion del estante que se está ordenando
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
  const deDonde = (s) => (parteTexto(s) ? deLaParte(s) : `de ${biblioteca.nombre}`);
  const enOrden = biblioteca.estantes.find((s) => s.idUbicacion === ordenando);
  const buscado = libros.data.find((l) => l.idLibro === buscadoId && l.ubicacion?.idBiblioteca === biblioteca.idBiblioteca);
  const lugarBuscado = buscado ? lugarEnEstante(buscado, libros.data) : null;
  const resaltado = lugarBuscado ? buscado : null;
  const listo = () => setParams({}, { replace: true });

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
            <BookcaseDiagram biblioteca={biblioteca} booksByShelf={porEstante} highlightId={activoId} libroResaltado={resaltado?.idLibro} onSelect={varias ? irA : undefined} size="lg" />
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1, textAlign: "center" }}>
              {varias && <>Tocá {t.femenino ? "una" : "un"} {t.parte} para ir a sus libros. {t.femenino ? "La" : "El"} 1 es {t.femenino ? "la" : "el"} de abajo{columna ? "" : " a la izquierda"}.<br /></>}
              Tocá un {biblioteca.tipo === "MESA" || biblioteca.tipo === "PILA" ? "libro" : "lomo"} para ver el libro.<br />
              Para ponerlo en su lugar, arrastralo (en el celular, mantenelo apretado y movelo). {biblioteca.tipo === "MESA" || biblioteca.tipo === "PILA" ? "Para separarlos en pilas, tocá uno." : "Para separar tandas, tocalo y dejá un espacio."}
            </Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            {estantes.map((s) => {
              // En su orden: primero los que tienen lugar, después el resto por título
              const lista = porEstante[s.idUbicacion] ?? [];
              const { ubicados, sinLugar } = separarPorLugar(lista);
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
                  {resaltado?.ubicacion.idUbicacion === s.idUbicacion && (
                    <Box role="status" sx={{
                      display: "flex", alignItems: "center", gap: 1, mb: 1.5, pl: 1.5, pr: 0.5, py: 0.5, borderRadius: 2,
                      border: "1px solid", borderColor: "primary.main", bgcolor: "background.paper", ...entrada(0),
                    }}>
                      <PlaceIcon aria-hidden color="primary" />
                      <Typography sx={{ flex: 1, minWidth: 0, py: 0.5 }}>
                        <b>«{resaltado.titulo}»</b> {estaAfuera(resaltado) ? "va acá (ahora está afuera)" : "está acá"}: {suLugarTexto(lugarBuscado, biblioteca.tipo)}
                      </Typography>
                      <Button size="small" onClick={listo}>Listo</Button>
                    </Box>
                  )}
                  {/* El estante al que se llegó (desde la ficha o tocándolo en el mueble) late para ubicarlo */}
                  <Box sx={{ mb: 1.5, borderRadius: "8px 8px 4px 4px", ...(activo === s.estante ? pulso : {}) }}>
                    <ShelfRow
                      deDonde={deDonde(s)} libros={lista} tipo={biblioteca.tipo} color={biblioteca.color} colorEstante={s.color}
                      idUbicacion={s.idUbicacion} ordenable={lista.length > 1} resaltadoId={resaltado?.idLibro}
                    />
                  </Box>
                  {lista.length ? (
                    <ListaPlegable
                      id={`lista-estante-${s.estante}`}
                      abierta={abiertas.includes(s.idUbicacion)}
                      onToggle={() => alternarLista(s.idUbicacion)}
                      cantidad={lista.length}
                      extra={lista.length > 1 && (
                        <Button size="small" startIcon={<ReorderIcon />} onClick={() => setOrdenando(s.idUbicacion)} aria-haspopup="dialog">
                          {ubicados.length ? "Cambiar el orden" : "Ordenar"}
                        </Button>
                      )}
                    >
                      <ListaDeLibros libros={ubicados.length ? ubicados : sinLugar} conTandas={ubicados.length > 0} />
                      {ubicados.length > 0 && sinLugar.length > 0 && (
                        <>
                          <Typography variant="overline" component="h3" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
                            Sin lugar en el estante · por título
                          </Typography>
                          <ListaDeLibros libros={sinLugar} />
                        </>
                      )}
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

      <OrdenarEstanteDialog
        open={Boolean(enOrden)}
        idUbicacion={enOrden?.idUbicacion}
        deDonde={enOrden ? deDonde(enOrden) : ""}
        tipo={biblioteca.tipo}
        libros={porEstante[ordenando] ?? []}
        onClose={() => setOrdenando(null)}
      />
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
function ListaPlegable({ id, abierta, onToggle, cantidad, extra, children }) {
  return (
    <Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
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
        {extra}
      </Box>
      <Collapse in={abierta} id={id}>
        {children}
      </Collapse>
    </Box>
  );
}

/** conTandas: los ubicados, con una línea donde empieza cada tanda (un espacio en el estante). */
function ListaDeLibros({ libros, conTandas = false }) {
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, pt: 1, display: "grid", gap: 1, gridTemplateColumns: "minmax(0, 1fr)" }}>
      {libros.map((l, i) => (
        <Box component="li" key={l.idLibro} sx={conTandas && i > 0 && l.espacioAntes ? { mt: 1, pt: 2, borderTop: "2px dashed", borderColor: "divider" } : undefined}>
          <BookListItem libro={l} showLocation={false} />
        </Box>
      ))}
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
