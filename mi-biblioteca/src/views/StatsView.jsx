import { useState } from "react";
import { useSelector } from "react-redux";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Chip, Link, Stack, Typography } from "@mui/material";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import PublicIcon from "@mui/icons-material/Public";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import ApartmentOutlinedIcon from "@mui/icons-material/ApartmentOutlined";
import StraightenIcon from "@mui/icons-material/Straighten";
import ScaleOutlinedIcon from "@mui/icons-material/ScaleOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import InsightsIcon from "@mui/icons-material/Insights";
import { useGetEstadisticasQuery } from "../api/api";
import { toApiError } from "../api/errors";
import { selectPerfil } from "../sesion";
import ProfileAvatar from "../components/ProfileAvatar";
import { Abecedario, Anillo, BarraPartida, Barras, Cifra, Columnas, Seccion } from "../components/Graficos";
import { SERIES } from "../components/series";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { EASE_REBOTE, entrada, levantar } from "../components/motion";
import {
  banderaDe, enumerar, equivalencias, formatoNumero, letrasFaltantes, masMovedizo, podio, porcentaje, ritmoPendientes,
} from "../domain/estadisticas";
import { paleta, tipoDe } from "../domain/muebles";
import { haceCuanto, plural } from "../domain/text";

const busqueda = (texto) => `/?q=${encodeURIComponent(texto)}`;
const grilla = (columnas) => ({ display: "grid", gap: { xs: 2, md: 3 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: columnas } });

/**
 * Estadísticas de toda la biblioteca: lo útil (qué hay, dónde, qué falta
 * cargar) y lo curioso (cuánto pesa, récords, el abecedario de los títulos),
 * más los números de cada perfil, que todos pueden ver.
 */
export default function StatsView() {
  const stats = useGetEstadisticasQuery();

  return (
    <Stack spacing={{ xs: 2.5, md: 3 }}>
      <Box sx={entrada(0)}>
        <Typography variant="h1">Números</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>Las estadísticas de la biblioteca: lo útil, lo curioso y los números de cada uno.</Typography>
      </Box>

      {stats.isLoading ? (
        <Loading label="Contando libros…" />
      ) : stats.isError ? (
        <ErrorState error={toApiError(stats.error)} onRetry={stats.refetch} title="No se pudieron calcular los números" />
      ) : stats.data.totales.libros === 0 ? (
        <EmptyState icon={<InsightsIcon />} title="Todavía no hay nada que contar"
          action={<Button component={RouterLink} to="/agregar" variant="contained">Agregar el primer libro</Button>}>
          Cuando cargues libros, acá vas a ver cuántas páginas suman, de dónde son sus autores, cuánto pesan y mucho más.
        </EmptyState>
      ) : (
        <Estadisticas s={stats.data} />
      )}
    </Stack>
  );
}

function Estadisticas({ s }) {
  return (
    <>
      <Panorama s={s} />
      <Curiosidades totales={s.totales} />
      <Box sx={grilla("repeat(2, minmax(0, 1fr))")}>
        <Pendientes s={s} />
        <Afuera afuera={s.afuera} />
      </Box>
      <Rankings s={s} />
      <Box sx={grilla("repeat(2, minmax(0, 1fr))")}>
        <Paises paises={s.paises} />
        <AutorasYAutores sexo={s.sexo} />
      </Box>
      <Box sx={grilla("repeat(2, minmax(0, 1fr))")}>
        <Largos largos={s.largos} totales={s.totales} />
        <Muebles muebles={s.muebles} />
      </Box>
      <Familia familia={s.familia} />
      <Records records={s.records} />
      <SeccionAbecedario abecedario={s.abecedario} />
      <Box sx={grilla("repeat(2, minmax(0, 1fr))")}>
        <Deseados deseados={s.deseados} />
        <PorCompletar p={s.porCompletar} />
      </Box>
    </>
  );
}

// ── Panorama ─────────────────────────────────────────────────────────────────

function Panorama({ s }) {
  const t = s.totales;
  const cifras = [
    { etiqueta: "Libros", valor: t.libros, icono: <AutoStoriesOutlinedIcon />, detalle: `en ${plural(t.muebles, "lugar", "lugares")}` },
    { etiqueta: "Páginas", valor: t.paginas, icono: <DescriptionOutlinedIcon />, detalle: t.librosConPaginas ? `${formatoNumero(t.paginas / t.librosConPaginas)} por libro` : "sin páginas cargadas" },
    { etiqueta: "Autores", valor: t.autores, icono: <PersonOutlineIcon /> },
    { etiqueta: "Países", valor: t.paises, icono: <PublicIcon />, detalle: "de sus autores" },
    { etiqueta: "Géneros", valor: t.generos, icono: <CategoryOutlinedIcon /> },
    { etiqueta: "Editoriales", valor: t.editoriales, icono: <ApartmentOutlinedIcon /> },
  ];
  return (
    <Box component="section" aria-label="Los números principales" sx={{
      display: "grid", gap: { xs: 1.5, md: 2 },
      gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(6, minmax(0, 1fr))" },
    }}>
      {cifras.map((c, i) => (
        <Box key={c.etiqueta} sx={entrada(i + 1)}>
          <Cifra etiqueta={c.etiqueta} valor={formatoNumero(c.valor)} icono={c.icono} detalle={c.detalle} />
        </Box>
      ))}
    </Box>
  );
}

function Curiosidades({ totales }) {
  const e = equivalencias(totales);
  if (!e) return null;
  const items = [
    { clave: "altura", icono: <StraightenIcon />, titulo: "Apilados miden", ...e.altura },
    { clave: "peso", icono: <ScaleOutlinedIcon />, titulo: "Todos juntos pesan", ...e.peso },
    { clave: "lectura", icono: <ScheduleIcon />, titulo: "Leerlos de corrido lleva", ...e.lectura },
  ];
  return (
    <Box component="section" aria-labelledby="curiosidades-titulo">
      <Typography id="curiosidades-titulo" variant="h3" component="h2" sx={{ mb: 1.5 }}>¿Sabías que…?</Typography>
      <Box sx={{ display: "grid", gap: { xs: 1.5, md: 2 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" } }}>
        {items.map((it, i) => (
          <Box key={it.clave} sx={{
            p: 2.5, borderRadius: 3, minWidth: 0, ...entrada(i + 3), ...levantar,
            bgcolor: "madera.fondo", border: "1px solid", borderColor: "divider",
            "& .icono": { transition: `transform .4s ${EASE_REBOTE}` },
            "@media (hover: hover)": { ...levantar["@media (hover: hover)"], "&:hover .icono": { transform: "rotate(-12deg) scale(1.15)" } },
          }}>
            <Box className="icono" aria-hidden sx={{ display: "inline-grid", color: "madera.dark", "& svg": { fontSize: 28 } }}>{it.icono}</Box>
            <Typography color="text.secondary" fontWeight={700} sx={{ mt: 0.5 }}>{it.titulo}</Typography>
            <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: "1.9rem", lineHeight: 1.15 }}>{it.valor}</Typography>
            <Typography fontWeight={600}>{it.comparacion}</Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Cuentas aproximadas, con un libro de tapa blanda típico{e.estimado ? " y el promedio de páginas para los libros que no las tienen cargadas" : ""}.
      </Typography>
    </Box>
  );
}

function Pendientes({ s }) {
  const { leidos, sinLeer, paginasSinLeer } = s.pendientes;
  const pct = porcentaje(leidos, s.totales.libros);
  const ritmo = ritmoPendientes(paginasSinLeer);
  return (
    <Seccion id="pendientes" titulo="La pila de pendientes">
      <Box sx={{ display: "flex", gap: 2.5, alignItems: "center", flexWrap: "wrap" }}>
        <Anillo valor={pct} etiqueta={`${pct} % de los libros ya los leyó alguien de la casa`} />
        <Box sx={{ flex: 1, minWidth: 180 }}>
          {leidos === 0 ? (
            <Typography fontWeight={700}>Nadie marcó libros como leídos todavía.</Typography>
          ) : sinLeer === 0 ? (
            <Typography fontWeight={700}>¡Entre todos leyeron la biblioteca entera!</Typography>
          ) : (
            <Typography fontWeight={700}>
              {leidos === 1 ? "1 libro ya lo leyó" : `${formatoNumero(leidos)} libros ya los leyó`} alguien de la casa.
            </Typography>
          )}
          {sinLeer > 0 && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {sinLeer === 1 ? "Queda 1 libro" : `Quedan ${formatoNumero(sinLeer)} libros`} que nadie leyó
              {paginasSinLeer > 0 ? `: ${formatoNumero(paginasSinLeer)} páginas.` : "."}
            </Typography>
          )}
          {ritmo && <Typography sx={{ mt: 1 }}>{ritmo}</Typography>}
        </Box>
      </Box>
    </Seccion>
  );
}

function Afuera({ afuera }) {
  const m = afuera.masAntiguo;
  return (
    <Seccion id="afuera" titulo="Afuera ahora"
      accion={afuera.total > 0 && <Button component={RouterLink} to="/actividad" size="small">Ver en Actividad</Button>}>
      {afuera.total === 0 ? (
        <Typography color="text.secondary">Todos los libros están en su lugar.</Typography>
      ) : (
        <>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, flexWrap: "wrap" }}>
            <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: "2.3rem", lineHeight: 1 }}>{formatoNumero(afuera.total)}</Typography>
            <Typography color="text.secondary">
              {afuera.total === 1 ? "libro fuera del estante" : "libros fuera del estante"}
              {afuera.leyendo > 0 && ` · ${formatoNumero(afuera.leyendo)} ${afuera.leyendo === 1 ? "se está leyendo" : "se están leyendo"}`}
              {afuera.fuera > 0 && ` · ${formatoNumero(afuera.fuera)} por otro motivo`}
            </Typography>
          </Box>
          {m && (
            <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
              <Typography variant="body2" color="text.secondary" fontWeight={700}>El que hace más tiempo que está afuera</Typography>
              <Typography sx={{ mt: 0.25 }}>
                <Link component={RouterLink} to={`/libros/${m.idLibro}`} fontWeight={700}>«{m.titulo}»</Link>
                {m.tenedor ? `: lo tiene ${m.tenedor.nombre}` : ""}
                {m.fueraDesde ? ` (salió ${haceCuanto(m.fueraDesde)})` : ""}.
              </Typography>
            </Box>
          )}
        </>
      )}
    </Seccion>
  );
}

function Rankings({ s }) {
  const columnas = [
    { id: "top-autores", titulo: "Autores", items: s.autores.map((a) => ({ clave: a.id, nombre: a.nombre, valor: a.libros, to: busqueda(a.nombre), detalle: `${plural(a.libros, "libro")} · ${formatoNumero(a.paginas)} páginas` })) },
    { id: "top-generos", titulo: "Géneros", items: s.generos.map((g) => ({ clave: g.id, nombre: g.nombre, valor: g.libros, to: `/?genero=${encodeURIComponent(g.nombre)}` })) },
    { id: "top-editoriales", titulo: "Editoriales", items: s.editoriales.map((e) => ({ clave: e.id, nombre: e.nombre, valor: e.libros, to: busqueda(e.nombre) })) },
  ];
  return (
    <Seccion id="rankings" titulo="Los que más aparecen" bajada="Tocá uno para ver sus libros.">
      <Box sx={{ display: "grid", gap: { xs: 2.5, md: 3 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" } }}>
        {columnas.map((c) => (
          <Box key={c.id} sx={{ minWidth: 0 }}>
            <Typography id={c.id} variant="h4" component="h3" sx={{ mb: 0.5, px: 1 }}>{c.titulo}</Typography>
            {c.items.length ? <Barras items={c.items} etiqueta={`${c.titulo} con más libros`} />
              : <Typography color="text.secondary" sx={{ px: 1 }}>Todavía ninguno.</Typography>}
          </Box>
        ))}
      </Box>
    </Seccion>
  );
}

function Paises({ paises }) {
  const [todos, setTodos] = useState(false);
  const LIMITE = 8;
  const visibles = todos ? paises : paises.slice(0, LIMITE);
  const items = visibles.map((p) => ({
    clave: p.idPais, nombre: p.nombre, valor: p.autores,
    detalle: `${plural(p.autores, "autor", "autores")} · ${plural(p.libros, "libro")}`,
    marca: banderaDe(p.nombre)
      ? <Box component="span" sx={{ fontSize: "1.15rem", lineHeight: 1 }}>{banderaDe(p.nombre)}</Box>
      : <PublicIcon sx={{ fontSize: 18, color: "text.secondary" }} />,
  }));
  return (
    <Seccion id="paises" titulo={paises.length ? `Vuelta al mundo: ${plural(paises.length, "país", "países")}` : "Vuelta al mundo"}
      bajada="De dónde son los autores de la biblioteca.">
      {paises.length === 0 ? (
        <Typography color="text.secondary">Ningún autor tiene el país cargado.</Typography>
      ) : (
        <>
          <Barras items={items} unidad={["autor", "autores"]} etiqueta="Autores por país" />
          {paises.length > LIMITE && (
            <Button size="small" onClick={() => setTodos((v) => !v)} sx={{ mt: 1 }} aria-expanded={todos}>
              {todos ? "Ver menos" : `Ver los ${paises.length} países`}
            </Button>
          )}
        </>
      )}
    </Seccion>
  );
}

function AutorasYAutores({ sexo }) {
  const partes = [
    { clave: "autoras", etiqueta: "Autoras", valor: sexo.autoras, serie: SERIES.naranja },
    { clave: "autores", etiqueta: "Autores", valor: sexo.autores, serie: SERIES.azul },
    ...(sexo.sinDato > 0 ? [{ clave: "sin-dato", etiqueta: "Sin dato", valor: sexo.sinDato, serie: SERIES.gris }] : []),
  ];
  const total = sexo.autoras + sexo.autores + sexo.sinDato;
  return (
    <Seccion id="sexo" titulo="Autoras y autores">
      {total === 0 ? (
        <Typography color="text.secondary">Todavía no hay autores cargados.</Typography>
      ) : (
        <>
          <BarraPartida partes={partes} etiqueta={`${sexo.autoras} autoras y ${sexo.autores} autores${sexo.sinDato ? `, ${sexo.sinDato} sin dato` : ""}`} />
          <Typography sx={{ mt: 2 }}>
            <strong>{plural(sexo.librosDeAutoras, "libro")}</strong> {sexo.librosDeAutoras === 1 ? "está escrito" : "están escritos"} por al menos una autora
            {" "}y <strong>{formatoNumero(sexo.librosDeAutores)}</strong> por al menos un autor.
          </Typography>
        </>
      )}
    </Seccion>
  );
}

function Largos({ largos, totales }) {
  const sinPaginas = totales.libros - totales.librosConPaginas;
  return (
    <Seccion id="largos" titulo="Largo de los libros" bajada="Cuántos libros hay según su cantidad de páginas.">
      {totales.librosConPaginas === 0 ? (
        <Typography color="text.secondary">Ningún libro tiene las páginas cargadas.</Typography>
      ) : (
        <>
          <Columnas items={largos.map((r) => ({ clave: r.desde, etiqueta: r.etiqueta, valor: r.libros }))} etiqueta="Libros por cantidad de páginas" />
          {sinPaginas > 0 && <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>{plural(sinPaginas, "libro")} sin páginas cargadas no {sinPaginas === 1 ? "aparece" : "aparecen"} acá.</Typography>}
        </>
      )}
    </Seccion>
  );
}

function Muebles({ muebles }) {
  const items = muebles.map((m) => {
    const tipo = tipoDe(m);
    const partes = [`${plural(m.libros, "libro")}`];
    if (m.estantes > 1 && m.estantesVacios > 0) partes.push(`${plural(m.estantesVacios, tipo.parte, tipo.partes)} ${tipo.femenino ? (m.estantesVacios === 1 ? "vacía" : "vacías") : (m.estantesVacios === 1 ? "vacío" : "vacíos")}`);
    if (m.masLleno?.etiqueta) partes.push(`el más lleno: ${m.masLleno.etiqueta} (${m.masLleno.libros})`);
    if (m.fuera > 0) partes.push(`${m.fuera} afuera`);
    return {
      clave: m.idBiblioteca, nombre: m.nombre, valor: m.libros, to: `/estantes/${m.idBiblioteca}`, detalle: partes.join(" · "),
      marca: <Box sx={{ width: 12, height: 12, borderRadius: "3px", bgcolor: paleta(m.color).marco, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.2)" }} />,
    };
  });
  const lleno = muebles.filter((m) => m.masLleno).reduce((a, m) => (m.masLleno.libros > (a?.masLleno.libros ?? 0) ? m : a), null);
  const vacios = muebles.reduce((s, m) => s + m.estantesVacios, 0);
  return (
    <Seccion id="muebles" titulo="Cómo están los muebles" bajada="Libros que tiene cada lugar (también los que están afuera).">
      {muebles.length === 0 ? (
        <Typography color="text.secondary">Todavía no hay lugares.</Typography>
      ) : (
        <>
          <Barras items={items} etiqueta="Libros por lugar" />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            {lleno && <>El más lleno de la casa: <strong>{lleno.nombre}{lleno.masLleno.etiqueta ? ` · ${lleno.masLleno.etiqueta}` : ""}</strong>, con {plural(lleno.masLleno.libros, "libro")}. </>}
            {vacios > 0 ? `Hay ${vacios === 1 ? "1 lugar vacío" : `${vacios} lugares vacíos`} para libros nuevos.` : "No queda ningún estante vacío."}
          </Typography>
        </>
      )}
    </Seccion>
  );
}

// ── Familia ──────────────────────────────────────────────────────────────────

function Familia({ familia }) {
  const perfilActivo = useSelector(selectPerfil);
  const { perfiles, compatibilidad, masLeido } = familia;
  if (perfiles.length === 0) return null;
  const ganadores = podio(perfiles);
  const movedizo = masMovedizo(perfiles);
  return (
    <Seccion id="familia" titulo="Números por perfil" bajada="Lo de cada uno, a la vista de todos.">
      {ganadores.length > 0 && <Podio ganadores={ganadores} />}

      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" } }}>
        {perfiles.map((p) => <TarjetaPerfil key={p.idUsuario} p={p} esVos={p.idUsuario === perfilActivo?.idUsuario} />)}
      </Box>

      <Box sx={{ ...grilla("repeat(2, minmax(0, 1fr))"), mt: 3 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" component="h3" sx={{ mb: 1 }}>Compatibilidad lectora</Typography>
          {compatibilidad.length === 0 ? (
            <Typography color="text.secondary">Aparece cuando al menos dos perfiles marquen libros leídos.</Typography>
          ) : (
            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.25 }}>
              {compatibilidad.slice(0, 6).map((c) => (
                <Box component="li" key={`${c.a.idUsuario}-${c.b.idUsuario}`} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Box aria-hidden sx={{ display: "flex", "& > *:last-of-type": { ml: -1 } }}>
                    <ProfileAvatar perfil={c.a} size={30} /><ProfileAvatar perfil={c.b} size={30} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography fontWeight={700} noWrap>{c.a.nombre} y {c.b.nombre}</Typography>
                    <Typography variant="body2" color="text.secondary">{c.enComun === 0 ? "Ningún libro en común" : `${plural(c.enComun, "libro")} en común`}</Typography>
                  </Box>
                  <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: "1.4rem" }}>{c.porcentaje} %</Typography>
                </Box>
              ))}
            </Box>
          )}
        </Box>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Box>
            <Typography variant="h4" component="h3" sx={{ mb: 0.5 }}>El más leído de la casa</Typography>
            {masLeido ? (
              <Typography>
                <Link component={RouterLink} to={`/libros/${masLeido.idLibro}`} fontWeight={700}>«{masLeido.titulo}»</Link>
                {masLeido.lectores.length > 1 ? `: lo leyeron ${enumerar(masLeido.lectores.map((l) => l.nombre))}.` : `: lo leyó ${masLeido.lectores[0].nombre}.`}
              </Typography>
            ) : <Typography color="text.secondary">Nadie marcó libros como leídos todavía.</Typography>}
          </Box>
          <Box>
            <Typography variant="h4" component="h3" sx={{ mb: 0.5 }}>Quien más se mueve</Typography>
            {movedizo ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <ProfileAvatar perfil={movedizo} size={30} />
                <Typography><strong>{movedizo.nombre}</strong>, con {plural(movedizo.movimientos, "movimiento")}: agregar, mover, sacar o devolver libros.</Typography>
              </Box>
            ) : <Typography color="text.secondary">Todavía nadie agregó, movió ni sacó libros.</Typography>}
          </Box>
        </Stack>
      </Box>
    </Seccion>
  );
}

/** Podio de lectores: el primero al medio y más alto. */
function Podio({ ganadores }) {
  const ALTOS = [96, 64, 44];
  const orden = ganadores.length === 3 ? [1, 0, 2] : ganadores.length === 2 ? [1, 0] : [0];
  return (
    <Box component="ol" aria-label="Los que más leyeron" sx={{ listStyle: "none", m: 0, p: 0, mb: 3, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: { xs: 1, sm: 2 } }}>
      {orden.map((i) => {
        const p = ganadores[i];
        return (
          <Box component="li" key={p.idUsuario} aria-label={`${i + 1}.º ${p.nombre}: ${plural(p.leidos, "libro leído", "libros leídos")}`}
            sx={{ display: "flex", flexDirection: "column", alignItems: "center", width: { xs: 96, sm: 130 }, ...entrada(3 - i) }}>
            <ProfileAvatar perfil={p} size={i === 0 ? 52 : 42} />
            <Typography fontWeight={700} noWrap sx={{ mt: 0.5, maxWidth: "100%" }}>{p.nombre}</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>{plural(p.leidos, "leído", "leídos")}</Typography>
            <Box aria-hidden sx={{
              mt: 0.75, width: "100%", height: ALTOS[i], borderRadius: "8px 8px 0 0", display: "grid", placeItems: "center",
              bgcolor: i === 0 ? "madera.main" : "madera.light", color: i === 0 ? "background.paper" : "madera.dark",
              fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 700, fontSize: "1.6rem",
            }}>
              {i + 1}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function TarjetaPerfil({ p, esVos }) {
  const filas = [
    ["Leídos", p.leidos ? `${formatoNumero(p.leidos)} · ${formatoNumero(p.paginasLeidas)} págs.` : "0"],
    ["Sacó para leer", plural(p.lecturas, "vez", "veces")],
    ["Tiene ahora", plural(p.tieneAhora, "libro")],
    ["Movimientos", formatoNumero(p.movimientos)],
    ["Deseados", formatoNumero(p.deseados)],
  ];
  return (
    <Box component="li" sx={{ p: 2, borderRadius: 3, border: "1px solid", borderColor: esVos ? "primary.light" : "divider", bgcolor: "background.paper", minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 1.5 }}>
        <ProfileAvatar perfil={p} size={40} />
        <Typography variant="h4" component="h3" noWrap sx={{ flex: 1, minWidth: 0 }}>{p.nombre}</Typography>
        {esVos && <Chip label="Vos" size="small" color="primary" variant="outlined" />}
      </Box>
      <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: 2, rowGap: 0.5 }}>
        {filas.map(([k, v]) => (
          <Box key={k} sx={{ display: "contents" }}>
            <Typography component="dt" color="text.secondary">{k}</Typography>
            <Typography component="dd" sx={{ m: 0, fontWeight: 700, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{v}</Typography>
          </Box>
        ))}
      </Box>
      {(p.autorFavorito || p.generoFavorito) && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, pt: 1.5, borderTop: "1px solid", borderColor: "divider" }}>
          {p.autorFavorito && <>Autor que más leyó: <strong>{p.autorFavorito.nombre}</strong>. </>}
          {p.generoFavorito && <>Género: <strong>{p.generoFavorito.nombre}</strong>.</>}
        </Typography>
      )}
    </Box>
  );
}

// ── Récords ──────────────────────────────────────────────────────────────────

function Records({ records: r }) {
  const libro = (l) => <Link component={RouterLink} to={`/libros/${l.idLibro}`} color="inherit" underline="hover">«{l.titulo}»</Link>;
  const figuritas = [
    r.ladrillo && { clave: "ladrillo", nombre: "El Ladrillo", titulo: libro(r.ladrillo), detalle: `${formatoNumero(r.ladrillo.paginas)} páginas: el más largo` },
    r.folleto && { clave: "folleto", nombre: "El Folleto", titulo: libro(r.folleto), detalle: `${formatoNumero(r.folleto.paginas)} páginas: el más corto` },
    r.tituloMasLargo && { clave: "largo", nombre: "Título más largo", titulo: libro(r.tituloMasLargo), detalle: `${[...r.tituloMasLargo.titulo.trim()].length} caracteres` },
    r.tituloMasCorto && { clave: "corto", nombre: "Título más corto", titulo: libro(r.tituloMasCorto), detalle: `${[...r.tituloMasCorto.titulo.trim()].length} caracteres` },
    r.autorFiel && {
      clave: "fiel", nombre: "Autor fiel",
      titulo: <Link component={RouterLink} to={busqueda(r.autorFiel.nombre)} color="inherit" underline="hover">{r.autorFiel.nombre}</Link>,
      detalle: `${formatoNumero(r.autorFiel.paginas)} páginas en ${plural(r.autorFiel.libros, "libro")}`,
    },
    r.trotamundos && { clave: "trotamundos", nombre: "El trotamundos", titulo: libro(r.trotamundos), detalle: `cambió de estante ${plural(r.trotamundos.veces, "vez", "veces")}` },
    r.masSacado && { clave: "sacado", nombre: "El más solicitado", titulo: libro(r.masSacado), detalle: `salió del estante ${plural(r.masSacado.veces, "vez", "veces")}` },
    r.generosTotales > 0 && {
      clave: "descubrir", nombre: "Géneros por descubrir", titulo: `${formatoNumero(r.generosPorDescubrir)} de ${formatoNumero(r.generosTotales)}`,
      detalle: r.generosPorDescubrir ? "todavía sin ningún libro en la biblioteca" : "¡hay libros de todos los géneros!",
    },
  ].filter(Boolean);
  if (figuritas.length === 0) return null;
  return (
    <Seccion id="records" titulo="Récords y curiosidades">
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
        {figuritas.map((f, i) => (
          <Box component="li" key={f.clave} sx={{
            position: "relative", p: 2, pl: 2.75, borderRadius: "6px 12px 12px 6px", minWidth: 0, overflow: "hidden",
            bgcolor: "background.paper", border: "1px solid", borderColor: "divider", ...levantar, ...entrada(i),
            // lomo de libro a la izquierda
            "&::before": { content: '""', position: "absolute", left: 0, top: 0, bottom: 0, width: 8, bgcolor: i % 2 ? "secondary.main" : "primary.main", opacity: 0.85 },
          }}>
            <Typography variant="overline" color="text.secondary" component="p" sx={{ lineHeight: 1.6 }}>{f.nombre}</Typography>
            <Typography variant="h4" component="p" sx={{ wordBreak: "break-word", mt: 0.25 }}>{f.titulo}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{f.detalle}</Typography>
          </Box>
        ))}
      </Box>
    </Seccion>
  );
}

function SeccionAbecedario({ abecedario }) {
  const faltan = letrasFaltantes(abecedario);
  return (
    <Seccion id="abecedario" titulo="El abecedario de la biblioteca"
      bajada={faltan.length === 0
        ? "¡Hay títulos con todas las letras, de la A a la Z!"
        : `Con qué letra empiezan los títulos. ${faltan.length === 1 ? "Falta un libro que empiece con" : "Faltan libros que empiecen con"} ${enumerar(faltan)}.`}>
      <Abecedario letras={abecedario} />
    </Seccion>
  );
}

function Deseados({ deseados }) {
  return (
    <Seccion id="deseados" titulo="Lista de deseos">
      {deseados.total === 0 ? (
        <Typography color="text.secondary">Nadie anotó libros deseados todavía.</Typography>
      ) : (
        <Typography>
          <Box component="span" sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: "2.3rem", lineHeight: 1, mr: 1 }}>{formatoNumero(deseados.total)}</Box>
          {deseados.total === 1 ? "libro deseado" : "libros deseados"}. Con {deseados.total === 1 ? "él" : "todos"}, la biblioteca crece un <strong>{deseados.crecimiento} %</strong>.
        </Typography>
      )}
    </Seccion>
  );
}

function PorCompletar({ p }) {
  const pendientes = [
    p.librosSinPaginas > 0 && `${plural(p.librosSinPaginas, "libro")} sin la cantidad de páginas`,
    p.librosSinGenero > 0 && `${plural(p.librosSinGenero, "libro")} sin género`,
    p.librosSinEditorial > 0 && `${plural(p.librosSinEditorial, "libro")} sin editorial`,
  ].filter(Boolean);
  const listas = [
    { clave: "pais", titulo: "Autores sin país", lista: p.autoresSinPais },
    { clave: "sexo", titulo: "Autores sin sexo cargado", lista: p.autoresSinSexo },
  ].filter((l) => l.lista.total > 0);
  const completo = pendientes.length === 0 && listas.length === 0;
  return (
    <Seccion id="por-completar" titulo="Datos por completar" bajada={completo ? undefined : "Lo que falta cargar para que los números sean más exactos."}>
      {completo ? (
        <Typography color="text.secondary">Está todo completo. ¡Impecable!</Typography>
      ) : (
        <Stack spacing={2}>
          {pendientes.length > 0 && (
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {pendientes.map((t) => <li key={t}><Typography>{t}</Typography></li>)}
            </Box>
          )}
          {listas.map((l) => (
            <Box key={l.clave}>
              <Typography fontWeight={700} sx={{ mb: 0.75 }}>{l.titulo} ({formatoNumero(l.lista.total)})</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                {l.lista.nombres.map((n) => (
                  <Chip key={n.id} label={n.nombre} size="small" clickable component={RouterLink} to={busqueda(n.nombre)} />
                ))}
                {l.lista.total > l.lista.nombres.length && (
                  <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center" }}>y {l.lista.total - l.lista.nombres.length} más</Typography>
                )}
              </Box>
            </Box>
          ))}
        </Stack>
      )}
    </Seccion>
  );
}
