import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CatalogNavbar from "./CatalogNavbar";
import { useAuth } from "./useAuth";
import useObjetoDetalle from "../hooks/useObjetoDetalle";
import { registrarEntrega } from "../services/objetosService";
import "../styles/seguimiento-objetos.css";

export default function RegistrarEntrega() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const { objeto, error, cargando } = useObjetoDetalle(id, token);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const admiteEntrega = objeto?.estado === "perdido" || objeto?.estado === "reservado";

  async function confirmar(evento) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const nombreReceptor = datos.get("nombreReceptor").trim();
    const documentoReceptor = datos.get("documentoReceptor").trim();
    if (!nombreReceptor || !documentoReceptor) {
      setAviso("Completa el nombre y el documento del receptor.");
      return;
    }

    setOcupado(true);
    setAviso("");
    try {
      await registrarEntrega(id, { nombreReceptor, documentoReceptor }, token);
      navigate("/entregados", { replace: true, state: { notice: "Entrega registrada." } });
    } catch (error) {
      setAviso(error.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="catalog-shell">
      <CatalogNavbar />
      <main className="detail-main seguimiento-main">
        <Link to={`/objetos/${id}`} className="detail-back">← Volver al objeto</Link>
        <header className="seguimiento-heading">
          <div>
            <h1>Registrar entrega</h1>
            <p>Verifica los datos de quien recoge el objeto antes de confirmar.</p>
          </div>
        </header>
        {cargando && <p role="status">Cargando el objeto…</p>}
        {!cargando && !admiteEntrega && (
          <p className="detail-feedback" role="alert">{error || "Este objeto ya no admite una entrega."}</p>
        )}
        {admiteEntrega && (
          <div className="seguimiento-entrega-layout">
            <form onSubmit={confirmar}>
              <section className="detail-card seguimiento-formulario">
                <h2>Datos de quien recoge</h2>
                {aviso && <p className="detail-feedback" role="alert">{aviso}</p>}
                <label>Nombre completo
                  <input name="nombreReceptor" maxLength={150} required />
                </label>
                <label>Documento o identificación
                  <input name="documentoReceptor" maxLength={50} required />
                </label>
                <p className="seguimiento-meta">La fecha y hora se guardan al confirmar.</p>
                {user?.nombreCompleto && <p className="seguimiento-meta">Registrado por <strong>{user.nombreCompleto}</strong></p>}
              </section>
              <div className="seguimiento-botones">
                <Link className="seguimiento-secundario" to={`/objetos/${id}`}>Cancelar</Link>
                <button type="submit" className="catalog-primary" disabled={ocupado}>
                  {ocupado ? "Registrando…" : "Confirmar entrega"}
                </button>
              </div>
            </form>
            <aside className="detail-card seguimiento-resumen">
              {objeto.imagenUrl && <img src={objeto.imagenUrl} alt={objeto.nombre} />}
              <p className="seguimiento-meta">Objeto #{objeto.codigo}</p>
              <h2>{objeto.nombre}</h2>
              <p>{objeto.ubicacion}</p>
              <p className="seguimiento-confirmacion">{objeto.estadoNombre} → Entregado</p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
