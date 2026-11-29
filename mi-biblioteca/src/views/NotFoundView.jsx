import { Link as RouterLink } from "react-router-dom";
import { Button } from "@mui/material";
import { EmptyState } from "../components/States";

export default function NotFoundView() {
  return (
    <EmptyState title="Esta página no existe" action={<Button component={RouterLink} to="/" variant="contained">Ir a los libros</Button>}>
      Puede que el enlace esté incompleto.
    </EmptyState>
  );
}
