import { useState } from "react";
import {
  Box, Button, FormControl, FormControlLabel, FormHelperText, FormLabel, Radio, RadioGroup, Stack, Typography,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import AddIcon from "@mui/icons-material/Add";
import { findShelf } from "../domain/location";
import { plural } from "../domain/text";

/**
 * Elegir dónde va el libro: primero la biblioteca (mueble), después el estante,
 * dibujado como un mueble de arriba hacia abajo. Radios nativos: se recorre con
 * Tab y flechas. La ubicación nunca se completa sola: la elige la persona.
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
        <Typography fontWeight={700}>Todavía no cargaste ninguna biblioteca</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Creá el mueble (por ejemplo «Living» con 5 estantes) para poder ubicar el libro. Lo que ya escribiste no se pierde.
        </Typography>
        <Button variant="outlined" startIcon={<AddIcon />} onClick={onCreateBiblioteca}>Crear biblioteca</Button>
        {error && <FormHelperText error id={errorId}>{error}</FormHelperText>}
      </Box>
    );
  }

  const estantes = elegida ? [...elegida.estantes].sort((a, b) => b.estante - a.estante) : [];

  return (
    <Stack spacing={2} id={id} tabIndex={-1} sx={{ outline: "none" }}>
      {ultima && (
        <Button
          variant="outlined" size="small" startIcon={<HistoryIcon />}
          onClick={() => { setBibliotecaId(ultima.biblioteca.idBiblioteca); onChange(ultima.estante.idUbicacion); }}
          sx={{ alignSelf: "flex-start", textAlign: "left" }}
        >
          Igual que el anterior: {ultima.biblioteca.nombre} · Estante {ultima.estante.estante}
        </Button>
      )}

      <FormControl error={Boolean(error) && !elegida}>
        <FormLabel id={`${id}-biblioteca`} sx={{ fontWeight: 700, color: "text.primary", mb: 1 }}>Biblioteca</FormLabel>
        <RadioGroup
          aria-labelledby={`${id}-biblioteca`}
          value={elegida?.idBiblioteca != null ? String(elegida.idBiblioteca) : ""}
          onChange={(e) => {
            const idB = Number(e.target.value);
            setBibliotecaId(idB);
            if (actual?.biblioteca.idBiblioteca !== idB) onChange(null);
          }}
          sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(auto-fill, minmax(170px, 1fr))" }, gap: 1 }}
        >
          {bibliotecas.map((b) => {
            const selected = elegida?.idBiblioteca === b.idBiblioteca;
            return (
              <FormControlLabel
                key={b.idBiblioteca}
                value={String(b.idBiblioteca)}
                control={<Radio size="small" />}
                label={
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={700} sx={{ lineHeight: 1.2, wordBreak: "break-word" }}>{b.nombre}</Typography>
                    <Typography variant="caption" color="text.secondary">{plural(b.estantes.length, "estante")}</Typography>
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

      {elegida && (
        <FormControl error={Boolean(error)}>
          <FormLabel id={`${id}-estante`} sx={{ fontWeight: 700, color: "text.primary" }}>Estante</FormLabel>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
            Se cuentan de abajo hacia arriba: el 1 es el de abajo de todo.
          </Typography>
          <RadioGroup
            aria-labelledby={`${id}-estante`}
            aria-describedby={error ? errorId : undefined}
            value={value != null && actual?.biblioteca.idBiblioteca === elegida.idBiblioteca ? String(value) : ""}
            onChange={(e) => onChange(Number(e.target.value))}
            sx={{
              p: 1, gap: 0.75, borderRadius: 2, maxWidth: 420,
              bgcolor: "madera.light", border: "3px solid", borderColor: "madera.main",
            }}
          >
            {estantes.map((s) => {
              const selected = s.idUbicacion === value;
              return (
                <FormControlLabel
                  key={s.idUbicacion}
                  value={String(s.idUbicacion)}
                  control={<Radio size="small" />}
                  label={
                    <Box sx={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 1 }}>
                      <Typography fontWeight={700}>
                        Estante {s.estante}
                        {s.estante === estantes.length && estantes.length > 1 ? " · arriba" : ""}
                        {s.estante === 1 && estantes.length > 1 ? " · abajo" : ""}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">{plural(s.cantidadLibros, "libro")}</Typography>
                    </Box>
                  }
                  slotProps={{ typography: { sx: { width: "100%" } } }}
                  sx={{
                    m: 0, pr: 1.5, minHeight: 44, borderRadius: 1,
                    bgcolor: selected ? "primary.main" : "background.paper",
                    color: selected ? "primary.contrastText" : "text.primary",
                    borderBottom: "3px solid", borderColor: selected ? "primary.dark" : "madera.main",
                    "& .MuiTypography-root": selected ? { color: "primary.contrastText" } : {},
                    "& .MuiRadio-root": selected ? { color: "primary.contrastText" } : {},
                  }}
                />
              );
            })}
          </RadioGroup>
        </FormControl>
      )}
      {error && <FormHelperText error id={errorId} sx={{ mt: -1 }}>{error}</FormHelperText>}
    </Stack>
  );
}
