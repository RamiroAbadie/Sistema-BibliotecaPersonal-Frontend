import { Alert, AlertTitle, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";

// ── Estados de carga, vacío y error, con el mismo lenguaje en toda la app ──

export function Loading({ label = "Cargando…" }) {
  return (
    <Box role="status" aria-live="polite" sx={{ display: "flex", alignItems: "center", gap: 2, justifyContent: "center", py: 8, color: "text.secondary" }}>
      <CircularProgress size={28} aria-hidden />
      <Typography>{label}</Typography>
    </Box>
  );
}

export function ErrorState({ error, onRetry, title = "No se pudo cargar" }) {
  return (
    <Alert
      severity="error"
      sx={{ my: 2 }}
      action={onRetry && <Button color="inherit" onClick={onRetry}>Reintentar</Button>}
    >
      <AlertTitle>{title}</AlertTitle>
      {error?.message ?? "Ocurrió un error inesperado."}
    </Alert>
  );
}

export function EmptyState({ icon, title, children, action }) {
  return (
    <Stack alignItems="center" textAlign="center" spacing={1.5} sx={{ py: { xs: 6, md: 8 }, px: 2, maxWidth: 520, mx: "auto" }}>
      {icon && <Box aria-hidden sx={{ color: "madera.main", "& svg": { fontSize: 56 } }}>{icon}</Box>}
      <Typography variant="h3" component="p">{title}</Typography>
      {children && <Typography color="text.secondary">{children}</Typography>}
      {action && <Box sx={{ pt: 1 }}>{action}</Box>}
    </Stack>
  );
}
