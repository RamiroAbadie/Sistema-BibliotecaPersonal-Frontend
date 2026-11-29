import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import AppShell from "./components/AppShell";
import HomeView from "./views/HomeView";
import BookView from "./views/BookView";
import AddBookView from "./views/AddBookView";
import EditBookView from "./views/EditBookView";
import ShelvesView from "./views/ShelvesView";
import BookcaseView from "./views/BookcaseView";
import NotFoundView from "./views/NotFoundView";

const TITULOS = [
  [/^\/agregar/, "Agregar libro"],
  [/^\/libros\/\d+\/editar/, "Editar libro"],
  [/^\/libros\//, "Libro"],
  [/^\/estantes/, "Estantes"],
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

export default function AppRoutes() {
  return (
    <AppShell>
      <RouteEffects />
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route path="/libros/:id" element={<BookView />} />
        <Route path="/libros/:id/editar" element={<EditBookView />} />
        <Route path="/agregar" element={<AddBookView />} />
        <Route path="/estantes" element={<ShelvesView />} />
        <Route path="/estantes/:id" element={<BookcaseView />} />
        <Route path="*" element={<NotFoundView />} />
      </Routes>
    </AppShell>
  );
}

