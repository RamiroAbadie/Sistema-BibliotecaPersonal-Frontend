import { useState } from "react";
import {
  Box, Button, FormControl, FormControlLabel, FormHelperText, FormLabel, Radio, RadioGroup, Stack, Typography,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import AddIcon from "@mui/icons-material/Add";
import { findShelf, parteTexto } from "../domain/location";
import { areaCss, conGrilla, dimensiones, esColumnaSimple, ordenLectura, paleta, posicionTexto, tipoDe } from "../domain/muebles";
import { inkFor } from "../domain/spines";
import { plural } from "../domain/text";
import { ICONOS_TIPO } from "./iconosTipo";

const visuallyHidden = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" };

const lugarDe = ({ biblioteca, estante }) => {
  const parte = parteTexto(estante);
  return parte && biblioteca.estantes.length > 1 ? `${biblioteca.nombre} · ${parte}` : biblioteca.nombre;
};

/**
 * Elegir dónde va el libro: primero el lugar (biblioteca, mesa, caja...),
 * después el estante, ubicado como en el mueble real. Radios nativos: se
 * recorre con Tab y flechas. La ubicación nunca se completa sola: la elige la
 * persona (si el lugar tiene una sola parte, elegir el lugar ya la elige).
 */
export default function ShelfPicker({ id, bibliotecas, value, onChange, error, lastUsedId, onCreateBiblioteca }) {
  const actual = findShelf(bibliotecas, value);
  const [bibliotecaId, setBibliotecaId] = useState(actual?.biblioteca.idBiblioteca ?? (bibliotecas.length === 1 ? bibliotecas[0].idBiblioteca : null));
  const elegida = bibliotecas.find((b) => b.idBiblioteca === (actual?.biblioteca.idBiblioteca ?? bibliotecaId));
  const ultima = lastUsedId != null && lastUsedId !== value ? findShelf(bibliotecas, lastUsedId) : null;
  const errorId = `${id}-error`;

  if (!bibliotecas.length) {
    return (
      <Box id={id} tabIndex={-1} sx={{ p: 2, borderRadius: 2, border: "1px dashed", borderColor: error ? "error.main" : "divider" }}>
        <Typography fontWeight={700}>Todavía no cargaste ningún lugar</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Creá el mueble o el lugar donde están los libros (por ejemplo «Living» con 5 estantes, o la mesa ratona) para poder ubicar el libro. Lo que ya escribiste no se pierde.
        </Typography>
        <Button variant="outlined" startIcon={<AddIcon />} onClick={onCreateBiblioteca}>Crear lugar</Button>
        {error && <FormHelperText error id={errorId}>{error}</FormHelperText>}
      </Box>
    );
  }

  const estantes = elegida ? conGrilla(elegida.estantes) : [];
  const t = tipoDe(elegida);
  const { columnas, filas } = dimensiones(estantes);
  const pal = paleta(elegida?.color);
  const varias = estantes.length > 1;
  const columna = esColumnaSimple(estantes);

  return (
    <Stack spacing={2} id={id} tabIndex={-1} sx={{ outline: "none" }}>
      {ultima && (
        <Button
          variant="outlined" size="small" startIcon={<HistoryIcon />}
          onClick={() => { setBibliotecaId(ultima.biblioteca.idBiblioteca); onChange(ultima.estante.idUbicacion); }}
          sx={{ alignSelf: "flex-start", textAlign: "left" }}
        >
          Igual que el anterior: {lugarDe(ultima)}
        </Button>
      )}

      <FormControl error={Boolean(error) && !elegida}>
        <FormLabel id={`${id}-biblioteca`} sx={{ fontWeight: 700, color: "text.primary", mb: 1 }}>Lugar</FormLabel>
        <RadioGroup
          aria-labelledby={`${id}-biblioteca`}
          value={elegida?.idBiblioteca != null ? String(elegida.idBiblioteca) : ""}
          onChange={(e) => {
            const idB = Number(e.target.value);
            setBibliotecaId(idB);
            const b = bibliotecas.find((x) => x.idBiblioteca === idB);
            // Un lugar de una sola parte (una mesa, una caja): elegirlo ya es elegir dónde va
            if (b?.estantes.length === 1) onChange(b.estantes[0].idUbicacion);
            else if (actual?.biblioteca.idBiblioteca !== idB) onChange(null);
          }}
          sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(auto-fill, minmax(170px, 1fr))" }, gap: 1 }}
        >
          {bibliotecas.map((b) => {
            const selected = elegida?.idBiblioteca === b.idBiblioteca;
            const tb = tipoDe(b);
            const Icono = ICONOS_TIPO[b.tipo] ?? ICONOS_TIPO.BIBLIOTECA;
            return (
              <FormControlLabel
                key={b.idBiblioteca}
                value={String(b.idBiblioteca)}
                control={<Radio size="small" />}
                label={
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={700} sx={{ lineHeight: 1.2, wordBreak: "break-word" }}>{b.nombre}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <Icono aria-hidden sx={{ fontSize: 15, color: "madera.dark" }} />
                      {b.estantes.length === 1 ? tb.nombre : plural(b.estantes.length, tb.parte, tb.partes)}
                    </Typography>
                  </Box>
                }
                sx={{
                  m: 0, pr: 1, py: 0.5, borderRadius: 2, border: "1px solid", alignItems: "center",
                  borderColor: selected ? "primary.main" : "divider",
                  bgcolor: selected ? "action.selected" : "background.paper",
                }}
              />
            );
          })}
        </RadioGroup>
      </FormControl>

      {elegida && varias && (
        <FormControl error={Boolean(error)}>
          <FormLabel id={`${id}-estante`} sx={{ fontWeight: 700, color: "text.primary" }}>{t.parte[0].toUpperCase() + t.parte.slice(1)}</FormLabel>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
            {columna
              ? `Se cuentan de abajo hacia arriba: ${t.femenino ? "la" : "el"} 1 es ${t.femenino ? "la" : "el"} de abajo de todo.`
              : `Así está armado «${elegida.nombre}»: elegí ${t.femenino ? "la" : "el"} ${t.parte} en el dibujo.`}
          </Typography>
          <Box sx={{ maxWidth: "100%", overflowX: "auto", pb: 0.5 }}>
          {/* Radios nativos ubicados como en el mueble: Tab entra al grupo y las flechas recorren en orden de lectura */}
          <RadioGroup
            aria-labelledby={`${id}-estante`}
            aria-describedby={error ? errorId : undefined}
            value={value != null && actual?.biblioteca.idBiblioteca === elegida.idBiblioteca ? String(value) : ""}
            onChange={(e) => onChange(Number(e.target.value))}
            sx={{
              display: "grid", gap: elegida.tipo && elegida.tipo !== "BIBLIOTECA" ? 1 : 0.75, p: 1, borderRadius: 2,
              maxWidth: columna ? 420 : "100%", width: columna ? undefined : "max-content", flexWrap: "nowrap",
              gridTemplateColumns: columna ? "minmax(0, 1fr)" : `repeat(${columnas}, minmax(${Math.max(56, Math.round(108 / Math.max(1, Math.min(...estantes.map((x) => x.ancho)))))}px, 130px))`,
              gridTemplateRows: `repeat(${filas}, minmax(44px, auto))`,
              bgcolor: elegida.tipo && elegida.tipo !== "BIBLIOTECA" ? "transparent" : pal.claro,
              border: elegida.tipo && elegida.tipo !== "BIBLIOTECA" ? "1px dashed" : `3px solid ${pal.marco}`,
              borderColor: elegida.tipo && elegida.tipo !== "BIBLIOTECA" ? "divider" : undefined,
            }}
          >
            {ordenLectura(estantes).map((s) => {
              const selected = s.idUbicacion === value;
              const posicion = posicionTexto(s, elegida);
              return (
                <FormControlLabel
                  key={s.idUbicacion}
                  value={String(s.idUbicacion)}
                  control={<Radio size="small" sx={columna ? undefined : { p: 0.5 }} />}
                  label={columna ? (
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", width: "100%", columnGap: 1 }}>
                      <Typography fontWeight={700} sx={{ lineHeight: 1.2, overflowWrap: "anywhere" }}>
                        {parteTexto(s)}
                        {s.estante === estantes.length ? " · arriba" : ""}
                        {s.estante === 1 ? " · abajo" : ""}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">{plural(s.cantidadLibros, "libro")}</Typography>
                    </Box>
                  ) : (
                    // Celda chica: nombre y cantidad; la posición la da el dibujo (y se lee en voz alta)
                    <Box sx={{ minWidth: 0, py: 0.5 }}>
                      <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.2, overflowWrap: "anywhere", hyphens: "auto" }}>{parteTexto(s)}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.2 }}>{plural(s.cantidadLibros, "libro")}</Typography>
                      {posicion && <Box component="span" sx={visuallyHidden}>{posicion}</Box>}
                    </Box>
                  )}
                  slotProps={{ typography: { sx: { width: "100%", minWidth: 0 } } }}
                  sx={{
                    ...areaCss(s, filas),
                    m: 0, pr: columna ? 1.5 : 0.75, minHeight: 44, minWidth: 0, borderRadius: 1, alignItems: "center",
                    bgcolor: selected ? "primary.main" : s.color ?? "background.paper",
                    color: selected ? "primary.contrastText" : s.color ? inkFor(s.color) : "text.primary",
                    borderBottom: "3px solid", borderColor: selected ? "primary.dark" : pal.marco,
                    "& .MuiTypography-root": selected ? { color: "primary.contrastText" } : s.color ? { color: inkFor(s.color) } : {},
                    "& .MuiRadio-root": selected ? { color: "primary.contrastText" } : {},
                  }}
                />
              );
            })}
          </RadioGroup>
          </Box>
        </FormControl>
      )}
      {elegida && !varias && (
        <Typography variant="body2" color="text.secondary">
          Va {elegida.tipo === "MESA" ? "sobre" : "en"} «{elegida.nombre}».
        </Typography>
      )}
      {error && <FormHelperText error id={errorId} sx={{ mt: -1 }}>{error}</FormHelperText>}
    </Stack>
  );
}
