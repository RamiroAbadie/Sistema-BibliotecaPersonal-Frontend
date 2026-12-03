import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { useGetPerfilesQuery } from "../api/api";
import { salirDelPerfil } from "../api/perfil";
import { selectorPara } from "../domain/navegacion";
import { perfilElegido, selectPerfil } from "../sesion";

/**
 * Sin perfil activo, cualquier pantalla lleva a «¿Quién está usando la
 * biblioteca?» y vuelve acá después de elegir. Si el perfil guardado en la
 * pestaña ya no existe en el servidor, vuelve al selector con un aviso.
 */
export default function RequirePerfil({ children }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const perfil = useSelector(selectPerfil);
  const perfiles = useGetPerfilesQuery(undefined, { skip: !perfil });
  const vigente = perfil && perfiles.isSuccess ? perfiles.data.find((p) => p.idUsuario === perfil.idUsuario) : undefined;
  const desaparecio = Boolean(perfil && perfiles.isSuccess && !vigente);

  useEffect(() => {
    if (desaparecio) dispatch(salirDelPerfil(`El perfil «${perfil.nombre}» ya no existe. Elegí quién está usando la biblioteca.`));
    // Si se renombró o cambió de avatar, se actualiza sin salir
    else if (vigente && (vigente.nombre !== perfil.nombre || (vigente.avatar ?? null) !== (perfil.avatar ?? null))) dispatch(perfilElegido(vigente));
  }, [desaparecio, vigente, perfil, dispatch]);

  if (!perfil || desaparecio) return <Navigate to={selectorPara(location)} replace />;
  return children;
}
