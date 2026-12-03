import { useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, ButtonBase, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ShelvesIcon from "@mui/icons-material/Shelves";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import { useGetBibliotecasQuery, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import BibliotecaDialog from "../components/BibliotecaDialog";
import { EASE_REBOTE, entrada, levantar } from "../components/motion";
import BookcaseDiagram from "../components/BookcaseDiagram";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { plural } from "../domain/text";
import { groupByShelf } from "../domain/location";
import { tipoDe } from "../domain/muebles";

export default function ShelvesView() {
  const bibliotecas = useGetBibliotecasQuery();
  const libros = useGetLibrosQuery();
  const [creando, setCreando] = useState(false);
  const porEstante = useMemo(() => groupByShelf(libros.data), [libros.data]);

  return (
    <Stack spacing={3}>
      <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
        <Box>
          <Typography variant="h1">Estantes</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>Los muebles y lugares de la casa, y qué hay en cada uno.</Typography>
        </Box>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Button startIcon={<QrCode2Icon />} component={RouterLink} to="/etiquetas">Etiquetas QR</Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setCreando(true)}>Nuevo lugar</Button>
        </Stack>
      </Box>

      {bibliotecas.isLoading ? (
        <Loading />
      ) : bibliotecas.isError ? (
        <ErrorState error={toApiError(bibliotecas.error)} onRetry={bibliotecas.refetch} />
      ) : bibliotecas.data.length === 0 ? (
        <EmptyState
          icon={<ShelvesIcon />}
          title="Todavía no hay lugares"
          action={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreando(true)}>Crear la primera</Button>}
        >
          Creá cada biblioteca, mesa o caja donde guardás libros, con la forma que tiene en la realidad. Después vas a poder ubicar cada libro en su lugar.
        </EmptyState>
      ) : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(auto-fill, minmax(260px, 1fr))" } }}>
          {bibliotecas.data.map((b, i) => (
            <Box component="li" key={b.idBiblioteca} sx={entrada(i)}>
              <ButtonBase
                component={RouterLink}
                to={`/estantes/${b.idBiblioteca}`}
                focusRipple
                sx={{
                  width: "100%", height: "100%", p: 2, gap: 2, borderRadius: 3, textAlign: "left",
                  display: "flex", alignItems: "stretch", justifyContent: "flex-start",
                  bgcolor: "background.paper", border: "1px solid", borderColor: "divider",
                  ...levantar,
                  // el mueble se inclina un poco hacia quien lo mira
                  "& .mueble": { transition: `transform .4s ${EASE_REBOTE}` },
                  "@media (hover: hover)": { ...levantar["@media (hover: hover)"], "&:hover .mueble": { transform: "rotate(-2.5deg) scale(1.05)" } },
                }}
              >
                <Box className="mueble" sx={{ width: 96, flexShrink: 0, alignSelf: "center" }}>
                  <BookcaseDiagram biblioteca={b} booksByShelf={porEstante} size="sm" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h3" component="h2" sx={{ wordBreak: "break-word" }}>{b.nombre}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                    {b.estantes.length > 1 ? plural(b.estantes.length, tipoDe(b).parte, tipoDe(b).partes) : tipoDe(b).descripcion}
                  </Typography>
                  <Typography fontWeight={700}>{plural(b.cantidadLibros, "libro")}</Typography>
                  {b.cantidadFuera > 0 && <Typography variant="body2" color="secondary.main" fontWeight={700}>{b.cantidadFuera} fuera del estante</Typography>}
                </Box>
              </ButtonBase>
            </Box>
          ))}
        </Box>
      )}
      <BibliotecaDialog open={creando} onClose={() => setCreando(false)} />
    </Stack>
  );
}
