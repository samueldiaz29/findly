import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCategorias, getEstados, getObjetos } from "../services/objetosService";
import { useAuth } from "../components/useAuth";

function mergeObjetosById(groups) {
  const byId = new Map();
  for (const list of groups) {
    for (const item of list) {
      if (!byId.has(String(item.id))) byId.set(String(item.id), item);
    }
  }
  return Array.from(byId.values()).sort((a, b) => (b.registradoEn || 0) - (a.registradoEn || 0));
}

export default function useObjetos() {
  const { isAdmin, token } = useAuth();
  const [items, setItems] = useState([]);
  const [sourceItems, setSourceItems] = useState([]);
  const [nombre, setNombre] = useState("");
  const [estadoSeleccionado, setEstadoSeleccionado] = useState("Todos");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("Todos");
  const [categorias, setCategorias] = useState([]);
  const [estados, setEstados] = useState([]);
  const estadosPromiseRef = useRef(null);
  const [, setQuery] = useState({ nombre: "", estado: "Todos" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const resolveEstados = useCallback(async () => {
    if (!estadosPromiseRef.current) {
      estadosPromiseRef.current = getEstados().then((rows) => {
        setEstados(rows);
        return rows;
      });
    }
    return estadosPromiseRef.current;
  }, []);

  const fetchCatalogo = useCallback(async (filters) => {
    const result = await getObjetos({ ...filters, token });
    if (!isAdmin || filters.estado !== "Todos") return result.items;
    if (result.items.some((item) => item.estado !== "perdido")) return result.items;

    // Fallback when the backend defaults omitted estadoId to "Perdido"
    const allEstados = await resolveEstados().catch(() => []);
    const otherEstados = allEstados.filter((est) => est.nombre.toLocaleLowerCase() !== "perdido");
    if (!otherEstados.length) return result.items;

    const settled = await Promise.allSettled(
      otherEstados.map((est) => getObjetos({ ...filters, estado: String(est.id), token }))
    );
    const extraGroups = settled
      .filter((entry) => entry.status === "fulfilled")
      .map((entry) => entry.value.items);
    return mergeObjetosById([result.items, ...extraGroups]);
  }, [isAdmin, resolveEstados, token]);

  const load = useCallback(async (filters = { nombre: "", estado: "Todos", categoriaId: "Todos" }) => {
    setLoading(true);
    setError("");
    const term = filters.nombre?.trim().toLocaleLowerCase() ?? "";
    const applyFilters = (rows) => rows.filter((item) =>
      (isAdmin || item.estado === "perdido") &&
      (!term || [item.nombre, item.descripcion, item.ubicacion].some((field) =>
        String(field ?? "").toLocaleLowerCase().includes(term)
      )) &&
      (filters.estado === "Todos" || String(item.estadoId) === String(filters.estado))
    );
    try {
      const loadedItems = await fetchCatalogo(filters);
      let summaryItems = loadedItems;
      const hayFiltros = Boolean(term) || filters.estado !== "Todos" || (filters.categoriaId && filters.categoriaId !== "Todos");
      if (isAdmin && hayFiltros) {
        try {
          summaryItems = await fetchCatalogo({ nombre: "", estado: "Todos", categoriaId: "Todos" });
        } catch (summaryError) {
          setError(`No se pudo actualizar el resumen de objetos: ${summaryError.message}`);
        }
      }
      setSourceItems(summaryItems);
      setItems(applyFilters(loadedItems));
    } catch (err) {
      setError(err.message || "No se pudo conectar con el backend.");
      setSourceItems([]);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [fetchCatalogo, isAdmin]);

  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);
  useEffect(() => {
    getCategorias().then(setCategorias).catch((err) => setError(err.message));
    resolveEstados().catch((err) => setError(err.message));
  }, [resolveEstados]);

  const search = useCallback((event, overrides = {}) => {
    event?.preventDefault();
    const selectedState = overrides.estado ?? estadoSeleccionado;
    const selectedStateId = selectedState === "Todos"
      ? "Todos"
      : (estados.find((state) =>
        String(state.id) === String(selectedState) ||
        state.nombre.toLocaleLowerCase() === String(selectedState).toLocaleLowerCase()
      )?.id ?? selectedState);
    const next = {
      nombre: overrides.nombre ?? nombre,
      estado: String(selectedStateId),
      categoriaId: overrides.categoriaId ?? categoriaSeleccionada,
    };
    setQuery(next);
    load(next);
  }, [nombre, estadoSeleccionado, categoriaSeleccionada, estados, load]);

  const counts = useMemo(
    () => Object.fromEntries(
      ["perdido", "reservado", "entregado", "eliminado"].map((status) => [
        status,
        sourceItems.filter((item) => item.estado === status).length,
      ])
    ),
    [sourceItems]
  );

  const clear = useCallback(() => {
    setNombre("");
    setEstadoSeleccionado("Todos");
    setCategoriaSeleccionada("Todos");
    const next = { nombre: "", estado: "Todos", categoriaId: "Todos" };
    setQuery(next);
    load(next);
  }, [load]);

  return {
    items,
    counts,
    nombre,
    setNombre,
    estadoSeleccionado,
    setEstadoSeleccionado,
    categoriaSeleccionada,
    categorias,
    estados,
    setCategoriaSeleccionada,
    loading,
    error,
    search,
    clear,
  };
}
