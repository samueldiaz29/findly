import { useCallback, useEffect, useMemo, useState } from "react";
import { getCategorias, getEstados, getObjetos } from "../services/objetosService";

export default function useObjetos() {
  const [items, setItems] = useState([]); const [sourceItems, setSourceItems] = useState([]);
  const [nombre, setNombre] = useState(""); const [estadoSeleccionado, setEstadoSeleccionado] = useState("Todos");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("Todos");
  const [categorias, setCategorias] = useState([]); const [estados, setEstados] = useState([]);
  const [, setQuery] = useState({ nombre: "", estado: "Todos" });
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = useCallback(async (filters = { nombre: "", estado: "Todos" }) => {
    setLoading(true); setError("");
    const applyFilters = (rows) => rows.filter((item) =>
      (!filters.nombre || item.nombre.toLocaleLowerCase().includes(filters.nombre.trim().toLocaleLowerCase())) &&
      (filters.estado === "Todos" || item.estadoNombre.toLocaleLowerCase() === filters.estado.toLocaleLowerCase())
    );
    try {
      const result = await getObjetos(filters);
      setSourceItems(result.items);
      setItems(applyFilters(result.items));
    } catch (err) {
      setError(err.message || "No se pudo conectar con el backend.");
      setSourceItems([]);
      setItems([]);
    }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);
  useEffect(() => {
    getCategorias().then(setCategorias).catch((err) => setError(err.message));
    getEstados().then(setEstados).catch((err) => setError(err.message));
  }, []);
  const search = useCallback((event, overrides = {}) => { event?.preventDefault(); const next = { nombre: overrides.nombre ?? nombre, estado: overrides.estado ?? estadoSeleccionado, categoriaId: overrides.categoriaId ?? categoriaSeleccionada }; setQuery(next); load(next); }, [nombre, estadoSeleccionado, categoriaSeleccionada, load]);
  const counts = useMemo(() => Object.fromEntries(["perdido", "reservado", "entregado", "eliminado"].map((status) => [status, sourceItems.filter((item) => item.estado === status).length])), [sourceItems]);
  const clear = useCallback(() => { setNombre(""); setEstadoSeleccionado("Todos"); setCategoriaSeleccionada("Todos"); const next = { nombre: "", estado: "Todos", categoriaId: "Todos" }; setQuery(next); load(next); }, [load]);
  return { items, counts, nombre, setNombre, estadoSeleccionado, setEstadoSeleccionado, categoriaSeleccionada, categorias, estados, setCategoriaSeleccionada, loading, error, search, clear };
}
