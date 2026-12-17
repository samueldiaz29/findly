import { API_BASE_URL } from "../api/apiUtil";
import { mapObjeto } from "../mappers/objetoMapper";

export function toObjetoRequest({ titulo, descripcion, lugarHallazgo, fechaHallazgo, imagenUrl, categoriaId }) {
  return {
    Titulo: titulo.trim(),
    Descripcion: descripcion.trim(),
    LugarHallazgo: lugarHallazgo.trim(),
    FechaHallazgo: `${fechaHallazgo}T00:00:00`,
    ImagenUrl: imagenUrl?.trim() || null,
    CategoriaId: Number(categoriaId),
  };
}

async function readApiMessage(response) {
  const payload = await response.json().catch(() => null);
  if (payload) {
    const errors = payload.errors ?? payload.Errors;
    if (errors) {
      const messages = Object.values(errors).flat().filter(Boolean);
      if (messages.length) return messages.join(" ");
    }
    return payload.message ?? payload.Message ?? payload.title ?? `La solicitud falló (${response.status}).`;
  }
  return `La solicitud falló (${response.status}).`;
}

export async function getCategorias() {
  const response = await fetch(`${API_BASE_URL}/api/v1/ObjetoCategoria/all`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`No se pudieron cargar las categorías (${response.status}).`);
  const payload = await response.json();
  const root = payload?.data ?? payload?.Data ?? payload;
  const rows = Array.isArray(root) ? root : root?.items ?? root?.Items ?? [];
  return rows.map((item) => ({ id: item.id ?? item.Id ?? item.categoriaId ?? item.CategoriaId, nombre: item.nombre ?? item.Nombre })).filter((item) => item.id && item.nombre);
}

export async function getEstados() {
  const response = await fetch(`${API_BASE_URL}/api/v1/ObjetoEstado/all`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`No se pudieron cargar los estados (${response.status}).`);
  const payload = await response.json();
  const root = payload?.data ?? payload?.Data ?? payload;
  const rows = Array.isArray(root) ? root : root?.items ?? root?.Items ?? [];
  return rows.map((item) => ({
    id: item.id ?? item.Id ?? item.estadoId ?? item.EstadoId,
    nombre: item.nombre ?? item.Nombre,
  })).filter((item) => item.id && item.nombre);
}

export async function createObjeto(request, token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/objetos`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(await readApiMessage(response));
  return response.status === 204 ? null : response.json().catch(() => null);
}

export async function uploadObjetoImage(file, token) {
  const body = new FormData();
  body.append("imagen", file);
  const response = await fetch(`${API_BASE_URL}/api/v1/objetos/imagenes`, {
    method: "POST",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    body,
  });
  if (!response.ok) throw new Error(await readApiMessage(response));
  const payload = await response.json();
  const data = payload?.data ?? payload?.Data ?? payload;
  return data?.imagenUrl ?? data?.ImagenUrl ?? "";
}

export async function getObjetos({ nombre = "", estado = "Todos", categoriaId = "Todos", token } = {}) {
  const params = new URLSearchParams();
  if (nombre.trim()) params.set("texto", nombre.trim());
  if (categoriaId && categoriaId !== "Todos") params.set("categoriaId", categoriaId);
  if (estado && estado !== "Todos") params.set("estadoId", estado);
  const path = `/api/v1/objetos${params.size ? `?${params}` : ""}`;
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE_URL}${path}`, { headers });
  if (!response.ok) throw new Error(`La API respondió con el error ${response.status}.`);
  const payload = await response.json();
  if (payload?.success === false || payload?.Success === false) throw new Error(payload?.message ?? payload?.Message ?? "La API no pudo consultar los objetos.");
  const root = payload?.data ?? payload?.Data ?? payload;
  const rows = Array.isArray(root) ? root : root?.items ?? root?.Items ?? root?.content ?? root?.Content ?? root?.data ?? root?.Data ?? [];
  if (!Array.isArray(rows)) throw new Error("La API devolvió una lista de objetos con formato inesperado.");
  return { items: rows.map(mapObjeto), total: root?.total ?? root?.Total ?? rows.length, summary: payload?.summary ?? payload?.Summary ?? root?.summary ?? root?.Summary ?? null };
}

async function solicitarObjeto(path, token, { method = "GET", datos, signal } = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (datos) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE_URL}/api/v1/objetos${path}`, {
    method, headers, body: datos ? JSON.stringify(datos) : undefined, signal,
  });
  if (!response.ok) throw new Error(await readApiMessage(response));
  if (response.status === 204) return null;

  const payload = await response.json();
  if (payload.success === false) throw new Error(payload.message || "La solicitud falló.");
  return payload.data ?? payload;
}

export async function getObjetoById(id, token, signal) {
  if (!/^\d+$/.test(String(id))) throw new Error("El identificador del objeto no es válido.");
  return mapObjeto(await solicitarObjeto(`/${id}`, token, { signal }));
}

export async function reservarObjeto(id, token) {
  return mapObjeto(await solicitarObjeto(`/${id}/reservar`, token, { method: "POST" }));
}

export function registrarEntrega(id, datos, token) {
  return solicitarObjeto(`/${id}/entregar`, token, { method: "POST", datos });
}

export async function getEntregados(token, signal) {
  const objetos = await solicitarObjeto("/entregados", token, { signal });
  return objetos.map(mapObjeto);
}

export async function getReservas(token, signal) {
  const objetos = await solicitarObjeto("/reservas", token, { signal });
  return objetos.map(mapObjeto);
}

export function retirarObjeto(id, token) {
  return solicitarObjeto(`/${id}`, token, { method: "DELETE" });
}
