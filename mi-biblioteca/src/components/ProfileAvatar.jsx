import { Box } from "@mui/material";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import SpaIcon from "@mui/icons-material/Spa";
import NightsStayIcon from "@mui/icons-material/NightsStay";
import LocalFloristIcon from "@mui/icons-material/LocalFlorist";
import SailingIcon from "@mui/icons-material/Sailing";
import LocalCafeIcon from "@mui/icons-material/LocalCafe";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ParkIcon from "@mui/icons-material/Park";
import HistoryEduIcon from "@mui/icons-material/HistoryEdu";
import AnchorIcon from "@mui/icons-material/Anchor";
import PetsIcon from "@mui/icons-material/Pets";
import { avatarDe, inicial } from "../domain/avatares";

const ICONOS = {
  sol: WbSunnyIcon, hoja: SpaIcon, luna: NightsStayIcon, flor: LocalFloristIcon, barco: SailingIcon, taza: LocalCafeIcon,
  nota: MusicNoteIcon, estrella: AutoAwesomeIcon, arbol: ParkIcon, pluma: HistoryEduIcon, ancla: AnchorIcon, gato: PetsIcon,
};

/**
 * Avatar de un perfil. variant="tapa": tapa de libro grande para el selector
 * (color de tela + ícono + inicial); variant="sello": círculo chico con la
 * inicial para la navegación. Decorativo: el nombre siempre va en texto al lado.
 */
export default function ProfileAvatar({ perfil, variant = "sello", size }) {
  const { clave, fondo, tinta } = avatarDe(perfil);
  const Icono = ICONOS[clave];

  if (variant === "sello") {
    const s = size ?? 32;
    return (
      <Box aria-hidden sx={{
        width: s, height: s, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center",
        bgcolor: fondo, color: tinta, fontWeight: 800, fontSize: s * 0.48, lineHeight: 1,
        boxShadow: "inset 0 0 0 2px rgba(255,255,255,.28), 0 1px 2px rgba(0,0,0,.25)",
        fontFamily: (t) => t.typography.h1.fontFamily,
      }}>
        {inicial(perfil?.nombre)}
      </Box>
    );
  }

  const s = size ?? 120;
  return (
    <Box aria-hidden sx={{
      position: "relative", width: s, height: s * 1.18, borderRadius: "4px 10px 10px 4px", flexShrink: 0, overflow: "hidden",
      bgcolor: fondo, color: tinta, display: "grid", placeItems: "center",
      // tela de encuadernación + lomo a la izquierda + luz de arriba a la izquierda
      backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.28) 0, rgba(0,0,0,.08) 9%, rgba(255,255,255,.12) 11%, transparent 14%),
        linear-gradient(160deg, rgba(255,255,255,.18), transparent 45%, rgba(0,0,0,.22)),
        repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 2px, transparent 2px 4px)`,
      boxShadow: "0 10px 24px rgba(0,0,0,.35), 0 2px 4px rgba(0,0,0,.3)",
      "&::after": {
        content: '""', position: "absolute", inset: `${s * 0.07}px ${s * 0.07}px ${s * 0.07}px ${s * 0.16}px`,
        border: "1.5px solid", borderColor: "rgba(255,236,190,.55)", borderRadius: 1,
      },
    }}>
      {/* Reflejo que cruza la tapa al pasar el mouse o enfocarla (lo dispara el contenedor con .brillo) */}
      <Box className="brillo" sx={{
        position: "absolute", inset: 0, pointerEvents: "none", zIndex: 1,
        background: "linear-gradient(105deg, transparent 38%, rgba(255,255,255,.32) 50%, transparent 62%)",
        backgroundSize: "260% 100%", backgroundPosition: "130% 0", transition: "background-position .8s cubic-bezier(.2,.7,.2,1)",
      }} />
      <Box sx={{ display: "grid", justifyItems: "center", gap: 0.5, pl: `${s * 0.08}px` }}>
        <Icono sx={{ fontSize: s * 0.4, filter: "drop-shadow(0 1px 1px rgba(0,0,0,.3))" }} />
        <Box sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 700, fontSize: s * 0.2, lineHeight: 1 }}>
          {inicial(perfil?.nombre)}
        </Box>
      </Box>
    </Box>
  );
}
