import { API_BASE_URL } from "../api/apiUtil";

const value = (source, ...keys) => keys.map((key) => source?.[key]).find((item) => item !== undefined && item !== null && item !== "");

export function formatObjetoDate(input) {
  if (!input) return "Fecha no disponible";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  const now = new Date();
  const time = new Intl.DateTimeFormat("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  const sameDay = date.toDateString() === now.toDateString();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (sameDay) return `Hoy, ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Ayer, ${time}`;
  const dayMonth = new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short" }).format(date).replace(".", "");
  return `${dayMonth}, ${time}`;
}

export function mapObjeto(item = {}) {
  const statusLabel = String(value(item, "estado", "Estado", "nombreEstado", "NombreEstado", "estadoNombre", "EstadoNombre") ?? "Perdido");
  const rawStatus = statusLabel.toLowerCase();
  const estado = rawStatus.includes("reserv") ? "reservado" : rawStatus.includes("entreg") ? "entregado" : rawStatus.includes("elimin") ? "eliminado" : "perdido";
  const date = value(item, "fechaRegistro", "FechaRegistro", "fechaCreacion", "FechaCreacion", "createdAt", "CreatedAt");
  const fechaHallazgo = value(item, "fechaHallazgo", "FechaHallazgo");
  return {
    id: value(item, "id", "Id", "objetoId", "ObjetoId") ?? crypto.randomUUID(),
    nombre: value(item, "nombre", "Nombre", "titulo", "Titulo") ?? "Objeto sin nombre",
    descripcion: value(item, "descripcion", "Descripcion") ?? "No se registró una descripción para este objeto.",
    estado,
    estadoId: value(item, "estadoId", "EstadoId") ?? "",
    estadoNombre: statusLabel,
    categoriaId: value(item, "categoriaId", "CategoriaId") ?? "",
    categoriaNombre: value(item, "categoriaNombre", "CategoriaNombre") ?? "",
    ubicacion: value(item, "ubicacion", "Ubicacion", "lugarHallazgo", "LugarHallazgo") ?? "Ubicación no disponible",
    fecha: formatObjetoDate(date),
    fechaHallazgo,
    fechaExpiracionReserva: value(item, "fechaExpiracionReserva", "FechaExpiracionReserva"),
    reservadoPor: value(item, "reservadoPor", "ReservadoPor"),
    nombreReceptor: value(item, "nombreReceptor", "NombreReceptor"),
    fechaEntrega: value(item, "fechaEntrega", "FechaEntrega"),
    entregadoPor: value(item, "entregadoPor", "EntregadoPor"),
    codigo: value(item, "codigo", "Codigo") ?? `FND-${String(value(item, "id", "Id", "objetoId", "ObjetoId") ?? "").padStart(3, "0")}`,
    imagenUrl: normalizeImageUrl(value(item, "imagenUrl", "ImagenUrl", "fotoUrl", "FotoUrl") ?? ""),
    registradoEn: date ? new Date(date).getTime() : 0,
  };
}

export function formatDetalleDate(input) {
  if (!input) return "Fecha no disponible";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium", timeStyle: "short", hour12: false,
  }).format(date);
}

function normalizeImageUrl(url) {
  if (!url || /^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
  return new URL(url, `${API_BASE_URL}/`).toString();
}
