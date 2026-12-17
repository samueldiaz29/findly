import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CatalogNavbar from "./CatalogNavbar";
import { useAuth } from "./useAuth";
import useObjetoDetalle from "../hooks/useObjetoDetalle";
import { formatDetalleDate } from "../mappers/objetoMapper";
import { reservarObjeto, retirarObjeto } from "../services/objetosService";
import "../styles/objeto-detalle.css";
import "../styles/seguimiento-objetos.css";

export default function ObjetoDetalle() {
  const { id } = useParams();
  return <Detalle key={id} id={id} />;
}

function Detalle({ id }) {
  const { token, isAdmin, isCliente } = useAuth();
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0);
  const { objeto, error, cargando } = useObjetoDetalle(id, token, revision);
  const [confirmada, setConfirmada] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const actualizar = useCallback(() => {
    setConfirmada(null);
    setRevision((anterior) => anterior + 1);
  }, []);

  const item = confirmada ?? objeto;
  const reservado = item?.estado === "reservado";
  const disponible = item?.estado === "perdido";
  const canDeliver = isAdmin && (disponible || reservado);

  async function reservar() {
    setOcupado(true);
    setFeedback("");
    try {
      setConfirmada(await reservarObjeto(id, token));
    } catch (error) {
      setFeedback(error.message);
      actualizar();
    } finally {
      setOcupado(false);
    }
  }

  async function retirar() {
    if (!window.confirm(`¿Retirar «${item.nombre}» del catálogo?`)) return;
    setOcupado(true);
    setFeedback("");
    try {
      await retirarObjeto(id, token);
      navigate("/objetos", { state: { notice: "Objeto retirado del catálogo." } });
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setOcupado(false);
    }
  }

  return <div className="catalog-shell detail-shell">
    <CatalogNavbar />
    <main className="detail-main">
      <Link to="/objetos" className="detail-back">← Volver a objetos</Link>
      {feedback && <p className="detail-feedback" role="alert">{feedback}</p>}
      {cargando ? <DetailSkeleton /> : !item ? (
        <section className="detail-state">
          <h1>Objeto no disponible</h1>
          <p role="alert">{error}</p>
          <Link className="catalog-primary" to="/objetos">Volver al catálogo</Link>
        </section>
      ) : <>
        <header className="detail-heading"><div><h1>{item.nombre}</h1><p>OBJETO #{item.codigo} <span>·</span> Publicado {formatDetalleDate(item.registradoEn || item.fechaHallazgo)}</p></div><span className={`detail-status status-${item.estado}`}>{item.estadoNombre}</span></header>
        <div className="detail-layout">
          <section className="detail-primary-column">
            <div className={`detail-photo ${!item.imagenUrl || imageFailed ? "has-no-photo" : ""}`}>
              {item.imagenUrl && !imageFailed ? <img src={item.imagenUrl} alt={item.nombre} onError={() => setImageFailed(true)} /> : <div className="detail-photo-fallback"><span>F</span><small>Fotografía no disponible</small></div>}
            </div>
            <article className="detail-card detail-description"><h2>Detalles del objeto</h2><p className="detail-copy">{item.descripcion}</p><div className="detail-facts"><div><span>Lugar del hallazgo</span><strong>{item.ubicacion}</strong></div><div><span>Fecha del hallazgo</span><strong>{formatDetalleDate(item.fechaHallazgo)}</strong></div></div></article>
          </section>
          <aside className="detail-card detail-actions-card">
            {reservado && <>
              <p className="catalog-eyebrow">RESERVA CONFIRMADA</p>
              <h2>Lo guardamos para ti.</h2>
              <p className="detail-intro">Recógelo antes de que termine tu reserva.</p>
              {item.fechaExpiracionReserva && <CuentaReserva fecha={item.fechaExpiracionReserva} alVencer={actualizar} />}
              {item.reservadoPor && <p className="seguimiento-reservado-por">Reservado para <strong>{item.reservadoPor}</strong></p>}
            </>}
            {disponible && <>
              <p className="catalog-eyebrow">OBJETO DISPONIBLE</p>
              <h2>Puede volver contigo.</h2>
              <div className="detail-reservation-note">
                <strong>Reserva por 24 horas</strong>
                <p>Si la reserva vence, el objeto vuelve al catálogo.</p>
              </div>
              {isCliente && <button className="detail-reserve-button" type="button" disabled={ocupado} onClick={reservar}>
                {ocupado ? "Reservando…" : "Reservar objeto por 24 h"}
              </button>}
            </>}
            {item.estado === "entregado" && <>
              <h2>Entrega registrada</h2>
              <p className="detail-intro">{formatDetalleDate(item.fechaEntrega)}</p>
              <Link to="/entregados">Ver historial de entregas</Link>
            </>}
            {isAdmin && <div className="seguimiento-gestion">
              {canDeliver && <Link className="catalog-primary" to={`/objetos/${id}/entrega`}>Registrar entrega</Link>}
              {item.estado !== "eliminado" && (
                <button className="detail-deliver-button" type="button" disabled={ocupado} onClick={retirar}>
                  {ocupado ? "Retirando…" : "Retirar objeto"}
                </button>
              )}
            </div>}
          </aside>
        </div>
      </>}
    </main>
    <footer className="catalog-footer"><span>Catálogo conectado con Findly API</span><span>¿Encontraste algo? Ayuda a que vuelva a casa.</span></footer>
  </div>;
}

function CuentaReserva({ fecha, alVencer }) {
  const vencimiento = Date.parse(fecha);
  const [ahora, setAhora] = useState(Date.now);
  const segundos = Math.min(24 * 60 * 60, Math.max(0, Math.ceil((vencimiento - ahora) / 1000)));

  useEffect(() => {
    if (!Number.isFinite(vencimiento)) return;
    const reloj = window.setInterval(() => setAhora(Date.now()), 1000);
    const fin = window.setTimeout(alVencer, Math.max(0, vencimiento - Date.now()) + 250);
    return () => {
      window.clearInterval(reloj);
      window.clearTimeout(fin);
    };
  }, [vencimiento, alVencer]);

  if (!Number.isFinite(vencimiento)) return null;
  const partes = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60];
  return (
    <div className="seguimiento-contador">
      <span>Tiempo restante</span>
      <strong>{partes.map((parte) => String(parte).padStart(2, "0")).join(":")}</strong>
      <small>Vence el {formatDetalleDate(fecha)}</small>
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