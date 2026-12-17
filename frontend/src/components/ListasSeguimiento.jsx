import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import CatalogNavbar from "./CatalogNavbar";
import { useAuth } from "./useAuth";
import { formatDetalleDate } from "../mappers/objetoMapper";
import { getEntregados, getReservas, retirarObjeto } from "../services/objetosService";
import "../styles/seguimiento-objetos.css";

function useLista(cargar, token) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    cargar(token, controller.signal)
      .then((datos) => {
        if (!controller.signal.aborted) setItems(datos);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [cargar, token]);

  return { items, setItems, error };
}

export function Entregados() {
  const { token } = useAuth();
  const { state } = useLocation();
  const { items, setItems, error } = useLista(getEntregados, token);
  const [aviso, setAviso] = useState(state?.notice ?? "");
  const [errorRetiro, setErrorRetiro] = useState("");
  const [retirando, setRetirando] = useState(null);

  async function retirar(objeto) {
    if (!window.confirm(`¿Retirar «${objeto.nombre}» del historial?`)) return;
    setRetirando(objeto.id);
    setAviso("");
    setErrorRetiro("");
    try {
      await retirarObjeto(objeto.id, token);
      setItems((anteriores) => anteriores.filter((item) => item.id !== objeto.id));
      setAviso("Objeto retirado.");
    } catch (error) {
      setErrorRetiro(error.message);
    } finally {
      setRetirando(null);
    }
  }

  return (
    <div className="catalog-shell">
      <CatalogNavbar />
      <main className="detail-main seguimiento-main">
        <header className="seguimiento-heading">
          <div>
            <h1>Objetos entregados</h1>
            <p>Consulta el registro de devoluciones.</p>
          </div>
          <Link className="seguimiento-secundario" to="/objetos">Ver todos los objetos</Link>
        </header>
        {(error || errorRetiro) && <p className="detail-feedback" role="alert">{error || errorRetiro}</p>}
        {aviso && <p className="seguimiento-confirmacion" role="status">{aviso}</p>}
        {!items && !error && <p role="status">Cargando entregas…</p>}
        {items && (
          <>
            <p className="seguimiento-confirmacion">
              <strong>{items.length}</strong> {items.length === 1 ? "objeto entregado" : "objetos entregados"}
            </p>
            {items.length === 0 ? <p>Aún no hay entregas registradas.</p> : (
              <section>
                <h2>Registro de entregas</h2>
                <div className="detail-card seguimiento-tabla">
                  <table>
                    <thead><tr>
                      <th scope="col">Objeto</th>
                      <th scope="col">Persona que recoge</th>
                      <th scope="col">Fecha de entrega</th>
                      <th scope="col">Registrado por</th>
                      <th scope="col">Acción</th>
                    </tr></thead>
                    <tbody>
                      {items.map((objeto) => (
                        <tr key={objeto.id}>
                          <th scope="row">{objeto.nombre}<small>#{objeto.codigo}</small></th>
                          <td>{objeto.nombreReceptor || "Sin registro"}</td>
                          <td>{formatDetalleDate(objeto.fechaEntrega)}</td>
                          <td>{objeto.entregadoPor || "Sin registro"}</td>
                          <td>
                            <button className="seguimiento-secundario" type="button"
                              aria-label={`Retirar ${objeto.nombre}`}
                              disabled={retirando !== null} onClick={() => retirar(objeto)}>
                              {retirando === objeto.id ? "Retirando…" : "Retirar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export function Reservas() {
  const { token, isAdmin } = useAuth();
  const { items, error } = useLista(getReservas, token);
  return (
    <div className="catalog-shell">
      <CatalogNavbar />
      <main className="detail-main seguimiento-main">
        <header className="seguimiento-heading"><h1>{isAdmin ? "Reservas activas" : "Mis reservas"}</h1></header>
        {error && <p className="detail-feedback" role="alert">{error}</p>}
        {!items && !error && <p role="status">Cargando reservas…</p>}
        {items?.length === 0 && <p>No hay reservas activas.</p>}
        {!!items?.length && (
          <ul className="seguimiento-lista">
            {items.map((objeto) => (
              <li className="detail-card" key={objeto.id}>
                <h2>{objeto.nombre}</h2>
                <p>Vence el {formatDetalleDate(objeto.fechaExpiracionReserva)}</p>
                {isAdmin && objeto.reservadoPor && <p>Reservado para {objeto.reservadoPor}</p>}
                <Link className="seguimiento-secundario" to={`/objetos/${objeto.id}`}>Ver reserva</Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
