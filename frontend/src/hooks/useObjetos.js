import { useCallback, useEffect, useMemo, useState } from "react";
import { getCategorias, getEstados, getObjetos } from "../services/objetosService";
import { useAuth } from "../components/useAuth";

export default function useObjetos() {
  const { isAdmin, token } = useAuth();
  const [items, setItems] = useState([]); const [sourceItems, setSourceItems] = useState([]);
  const [nombre, setNombre] = useState(""); const [estadoSeleccionado, setEstadoSeleccionado] = useState("Todos");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("Todos");
  const [categorias, setCategorias] = useState([]); const [estados, setEstados] = useState([]);
  const [, setQuery] = useState({ nombre: "", estado: "Todos" });
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = useCallback(async (filters = { nombre: "", estado: "Todos", categoriaId: "Todos" }) => {
    setLoading(true); setError("");
    const applyFilters = (rows) => rows.filter((item) =>
      (isAdmin || item.estado === "perdido") &&
      (!filters.nombre || item.nombre.toLocaleLowerCase().includes(filters.nombre.trim().toLocaleLowerCase())) &&
      (filters.estado === "Todos" || String(item.estadoId) === String(filters.estado))
    );
    try {
      const result = await getObjetos({ ...filters, token });
      let summaryItems = result.items;
      const hayFiltros = filters.nombre?.trim() || filters.estado !== "Todos" || (filters.categoriaId && filters.categoriaId !== "Todos");
      if (isAdmin && hayFiltros) {
        try {
          summaryItems = (await getObjetos({ token })).items;
        } catch (summaryError) {
          setError(`No se pudo actualizar el resumen de objetos: ${summaryError.message}`);
        }
      }
      setSourceItems(summaryItems);
      setItems(applyFilters(result.items));
    } catch (err) {
      setError(err.message || "No se pudo conectar con el backend.");
      setSourceItems([]);
      setItems([]);
    }
    finally { setLoading(false); }
  }, [isAdmin, token]);
  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);
  useEffect(() => {
    getCategorias().then(setCategorias).catch((err) => setError(err.message));
    getEstados().then(setEstados).catch((err) => setError(err.message));
  }, []);
  const search = useCallback((event, overrides = {}) => { event?.preventDefault(); const selectedState = overrides.estado ?? estadoSeleccionado; const selectedStateId = selectedState === "Todos" ? "Todos" : (estados.find((state) => String(state.id) === String(selectedState) || state.nombre.toLocaleLowerCase() === String(selectedState).toLocaleLowerCase())?.id ?? selectedState); const next = { nombre: overrides.nombre ?? nombre, estado: String(selectedStateId), categoriaId: overrides.categoriaId ?? categoriaSeleccionada }; setQuery(next); load(next); }, [nombre, estadoSeleccionado, categoriaSeleccionada, estados, load]);
  const counts = useMemo(() => Object.fromEntries(["perdido", "reservado", "entregado", "eliminado"].map((status) => [status, sourceItems.filter((item) => item.estado === status).length])), [sourceItems]);
  const clear = useCallback(() => { setNombre(""); setEstadoSeleccionado("Todos"); setCategoriaSeleccionada("Todos"); const next = { nombre: "", estado: "Todos", categoriaId: "Todos" }; setQuery(next); load(next); }, [load]);
  return { items, counts, nombre, setNombre, estadoSeleccionado, setEstadoSeleccionado, categoriaSeleccionada, categorias, estados, setCategoriaSeleccionada, loading, error, search, clear };
}
