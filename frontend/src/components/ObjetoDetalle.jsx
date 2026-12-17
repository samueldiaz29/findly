import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CatalogNavbar from "./CatalogNavbar";
import { useAuth } from "./useAuth";
import { getObjetoById } from "../services/objetosService";
import "../styles/objeto-detalle.css";

const statusClass = (status) =>
  String(status || "perdido")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");

const detailDate = (input) => {
  if (!input) return "Fecha no disponible";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", "");
};

export default function ObjetoDetalle() {
  const { id } = useParams();
  const { isAdmin, isGuest, logout } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setItem(null);
    setImageFailed(false);
    getObjetoById(id)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "No se pudo cargar el objeto.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const unavailableAction = () => {
    if (isGuest) {
      logout();
      return;
    }
    setFeedback(
      "Esta acción todavía no está disponible: el backend no ofrece el endpoint correspondiente."
    );
  };

  const canReserve = isGuest || item?.estado === "perdido";
  const canDeliver =
    isGuest ||
    (isAdmin && (item?.estado === "perdido" || item?.estado === "reservado"));

  return (
    <div className="catalog-shell detail-shell">
      <CatalogNavbar />
      <main className="detail-main">
        <Link to="/objetos" className="detail-back">
          ← Volver a objetos
        </Link>
        {loading ? (
          <DetailSkeleton />
        ) : error ? (
          <section className="detail-state">
            <span className="catalog-eyebrow">FINDLY · OBJETOS QUE VUELVEN</span>
            <h1>No encontramos este objeto</h1>
            <p>{error}</p>
            <Link className="catalog-primary" to="/objetos">
              Volver al catálogo
            </Link>
          </section>
        ) : (
          <>
            <header className="detail-heading">
              <div>
                <h1>{item.nombre}</h1>
                <p>
                  OBJETO #{item.codigo} <span>·</span> Publicado{" "}
                  {detailDate(item.registradoEn || item.fechaHallazgo)}
                </p>
              </div>
              <span className={`detail-status status-${statusClass(item.estadoNombre)}`}>
                {item.estadoNombre}
              </span>
            </header>
            {feedback && (
              <div className="detail-feedback" role="status">
                {feedback}
              </div>
            )}
            <div className="detail-layout">
              <section className="detail-primary-column">
                <div
                  className={`detail-photo ${!item.imagenUrl || imageFailed ? "has-no-photo" : ""}`}
                >
                  {item.imagenUrl && !imageFailed ? (
                    <img
                      src={item.imagenUrl}
                      alt={item.nombre}
                      onError={() => setImageFailed(true)}
                    />
                  ) : (
                    <div className="detail-photo-fallback">
                      <span>F</span>
                      <small>Fotografía no disponible</small>
                    </div>
                  )}
                </div>
                <article className="detail-card detail-description">
                  <p className="catalog-eyebrow">CONÓCELO MEJOR</p>
                  <h2>Los detalles hacen la diferencia</h2>
                  <p className="detail-copy">{item.descripcion}</p>
                  <div className="detail-facts">
                    <div>
                      <span>Lugar del hallazgo</span>
                      <strong>{item.ubicacion}</strong>
                    </div>
                    <div>
                      <span>Fecha del hallazgo</span>
                      <strong>{detailDate(item.fechaHallazgo)}</strong>
                    </div>
                  </div>
                </article>
              </section>
              <aside className="detail-card detail-actions-card">
                <p className="catalog-eyebrow">¿RECONOCES ESTE OBJETO?</p>
                <h2>Puede volver contigo.</h2>
                <p className="detail-intro">
                  {isGuest
                    ? "Inicia sesión o crea una cuenta para poder reservar este objeto."
                    : "Si crees que es tuyo, resérvalo y acércate al punto de recogida para verificarlo."}
                </p>
                <div className="detail-reservation-note">
                  <strong>Una reserva. 24 horas.</strong>
                  <p>
                    Durante ese tiempo nadie más podrá reservarlo. Si no lo
                    recoges, volverá a estar disponible.
                  </p>
                </div>
                <button
                  className="detail-reserve-button"
                  type="button"
                  disabled={!canReserve}
                  onClick={unavailableAction}
                >
                  {isGuest
                    ? "Inicia sesión para reservar"
                    : item.estado === "reservado"
                      ? "Objeto reservado"
                      : item.estado === "entregado"
                        ? "Objeto entregado"
                        : item.estado === "eliminado"
                          ? "Objeto no disponible"
                          : "Reservar objeto por 24 h"}
                </button>
                <small className="detail-action-caption">
                  Sin costo · Una reserva por objeto
                </small>
                <div className="detail-divider" />
                <p className="detail-management-label">
                  GESTIÓN DEL PUNTO DE RECOGIDA
                </p>
                <button
                  className="detail-deliver-button"
                  type="button"
                  disabled={!canDeliver}
                  onClick={unavailableAction}
                >
                  {isGuest ? "Inicia sesión para gestionar" : "Registrar entrega"}
                </button>
                <small className="detail-action-caption">
                  Solo después de verificar a la persona que lo recoge.
                </small>
                {!isAdmin && !isGuest && (
                  <small className="detail-role-note">
                    Acción disponible para el personal administrador.
                  </small>
                )}
              </aside>
            </div>
          </>
        )}
      </main>
      <footer className="catalog-footer">
        <span>Catálogo conectado con Findly API</span>
        <span>¿Encontraste algo? Ayuda a que vuelva a casa.</span>
      </footer>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="detail-skeleton" aria-label="Cargando detalle del objeto">
      <div className="detail-skeleton-heading" />
      <div className="detail-layout">
        <div>
          <div className="detail-skeleton-photo" />
          <div className="detail-skeleton-card" />
        </div>
        <div className="detail-skeleton-card side" />
      </div>
    </div>
  );
}