import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import AppShell from "./components/AppShell";
import RequirePerfil from "./components/RequirePerfil";
import HomeView from "./views/HomeView";
import BookView from "./views/BookView";
import AddBookView from "./views/AddBookView";
import EditBookView from "./views/EditBookView";
import ShelvesView from "./views/ShelvesView";
import BookcaseView from "./views/BookcaseView";
import ActivityView from "./views/ActivityView";
import StatsView from "./views/StatsView";
import EtiquetasView from "./views/EtiquetasView";
import ProfilesView from "./views/ProfilesView";
import NotFoundView from "./views/NotFoundView";

const TITULOS = [
  [/^\/agregar/, "Agregar libro"],
  [/^\/libros\/\d+\/editar/, "Editar libro"],
  [/^\/libros\//, "Libro"],
  [/^\/estantes/, "Estantes"],
  [/^\/actividad/, "Actividad"],
  [/^\/estadisticas/, "Números"],
  [/^\/etiquetas/, "Etiquetas QR"],
];

/** Título de pestaña por pantalla y scroll arriba al navegar (sin pisar los #anclas). */
function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const t = TITULOS.find(([re]) => re.test(pathname));
    document.title = t ? `${t[1]} · Mi Biblioteca` : "Mi Biblioteca";
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

/** Dirección corta de las etiquetas QR (/l/12): menos datos en el QR, módulos más grandes. */
function DesdeEtiqueta() {
  const { id } = useParams();
  return <Navigate to={`/libros/${id}`} replace />;
}

function Biblioteca() {
  return (
    <RequirePerfil>
      <AppShell>
        <RouteEffects />
        <Routes>
          <Route path="/" element={<HomeView />} />
          <Route path="/libros/:id" element={<BookView />} />
          <Route path="/libros/:id/editar" element={<EditBookView />} />
          <Route path="/agregar" element={<AddBookView />} />
          <Route path="/estantes" element={<ShelvesView />} />
          <Route path="/estantes/:id" element={<BookcaseView />} />
          <Route path="/actividad" element={<ActivityView />} />
          <Route path="/estadisticas" element={<StatsView />} />
          <Route path="/etiquetas" element={<EtiquetasView />} />
          <Route path="/l/:id" element={<DesdeEtiqueta />} />
          <Route path="*" element={<NotFoundView />} />
        </Routes>
      </AppShell>
    </RequirePerfil>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/perfiles" element={<ProfilesView />} />
      <Route path="*" element={<Biblioteca />} />
    </Routes>
  );
}
