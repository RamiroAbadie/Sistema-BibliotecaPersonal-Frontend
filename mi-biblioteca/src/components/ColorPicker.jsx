import { useId } from "react";
import { Box, Tooltip, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import ColorizeOutlinedIcon from "@mui/icons-material/ColorizeOutlined";
import { COLORES, nombreColor } from "../domain/muebles";
import { inkFor } from "../domain/spines";

const visuallyHidden = { position: "absolute", top: "50%", left: "50%", opacity: 0, width: 1, height: 1, margin: 0, pointerEvents: "none" };

/**
 * Muestras de color como radios nativos (Tab entra al grupo, las flechas
 * recorren) más «otro color» libre. value null = la madera de la app.
 * sinColor: texto de la opción null (por ejemplo «Como el mueble»).
 */
export default function ColorPicker({ label, value, onChange, sinColor, size = 34 }) {
  const name = useId();
  const propio = value && !COLORES.some((c) => c.color?.toUpperCase() === value.toUpperCase());
  const opciones = sinColor ? [{ color: null, nombre: sinColor }, ...COLORES.slice(1)] : COLORES;

  return (
    <Box role="radiogroup" aria-label={label}>
      <Typography component="p" variant="body2" fontWeight={700} sx={{ mb: 0.75 }}>
        {label}: <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>{value == null && sinColor ? sinColor : nombreColor(value)}</Box>
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
        {opciones.map((o) => {
          const checked = o.color == null ? value == null : o.color.toUpperCase() === value?.toUpperCase();
          return (
            <Tooltip key={o.nombre} title={o.nombre} disableTouchListener>
              <Box component="label" sx={muestra(size, checked)}>
                <input type="radio" name={name} checked={checked} onChange={() => onChange(o.color)} aria-label={o.nombre} style={visuallyHidden} />
                <Box aria-hidden sx={{
                  width: "100%", height: "100%", borderRadius: "50%", display: "grid", placeItems: "center",
                  background: o.color ?? "linear-gradient(135deg, var(--mui-palette-madera-light), var(--mui-palette-madera-main) 55%, var(--mui-palette-madera-dark))",
                  color: o.color ? inkFor(o.color) : "#1F1B16",
                }}>
                  {checked && <CheckIcon sx={{ fontSize: size * 0.55 }} />}
                </Box>
              </Box>
            </Tooltip>
          );
        })}
        <Tooltip title="Otro color" disableTouchListener>
          <Box component="label" sx={muestra(size, propio)}>
            <input type="color" value={propio ? value : "#8A5A35"} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label="Otro color" style={visuallyHidden} />
            <Box aria-hidden sx={{
              width: "100%", height: "100%", borderRadius: "50%", display: "grid", placeItems: "center",
              background: propio ? value : "conic-gradient(#A23B2E, #D9A441, #8FA68E, #3E5C76, #5B3A5E, #A23B2E)",
              color: propio ? inkFor(value) : "#fff",
            }}>
              {propio ? <CheckIcon sx={{ fontSize: size * 0.55 }} /> : <ColorizeOutlinedIcon sx={{ fontSize: size * 0.5, filter: "drop-shadow(0 0 2px rgba(0,0,0,.6))" }} />}
            </Box>
          </Box>
        </Tooltip>
      </Box>
    </Box>
  );
}

const muestra = (size, checked) => ({
  position: "relative", width: size, height: size, p: "3px", borderRadius: "50%", cursor: "pointer", flexShrink: 0,
  border: "2px solid", borderColor: checked ? "primary.main" : "divider",
  transition: "transform .15s, border-color .2s",
  "&:hover": { transform: "scale(1.08)" },
  "&:has(input:focus-visible)": { outline: "3px solid var(--mui-palette-primary-main)", outlineOffset: 2 },
});
