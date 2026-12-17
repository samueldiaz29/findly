import { useState } from "react";
import Topbar from "./components/Topbar";
import CrudPage from "./components/CrudPage";
import LoginPage from "./components/LoginPage";
import { useAuth } from "./components/useAuth";
import ObjetosCatalogo from "./components/ObjetosCatalogo";
import RegistrarObjeto from "./components/RegistrarObjeto";
import { Link, Route, Routes } from "react-router-dom";
import ObjetoDetalle from "./components/ObjetoDetalle";
import ProtectedRoute from "./components/ProtectedRoute";
import RegistrarEntrega from "./components/RegistrarEntrega";
import { Entregados, Reservas } from "./components/ListasSeguimiento";

const stateConfig = {
  key: "states",
  singular: "Estado",
  plural: "Estados de objeto",
  article: "del estado",
  subtitle: "Consulta los estados que organizan el recorrido de cada hallazgo.",
  codePrefix: "EST-",
  createLabel: "Nuevo estado",
  apiPath: "/api/v1/ObjetoEstado",
};

const categoryConfig = {
  key: "categories",
  singular: "Categoría",
  plural: "Categorías de objeto",
  article: "de la categoría",
  subtitle: "Organiza los hallazgos por tipo de objeto.",
  codePrefix: "CAT-",
  createLabel: "Nueva categoría",
  apiPath: "/api/v1/ObjetoCategoria",
};

export default function App() {
  const { isAuthenticated, isGuest } = useAuth();
  const [activeModule, setActiveModule] = useState("states");
  const [states, setStates] = useState([]);
  const [categories, setCategories] = useState([]);

  const config = {
    ...(activeModule === "states" ? stateConfig : categoryConfig),
    onSwitch: setActiveModule,
  };

  if (!isAuthenticated && !isGuest) return <LoginPage />;

  return (
    <Routes>
      <Route path="/" element={<ObjetosCatalogo />} />
      <Route path="/objetos" element={<ObjetosCatalogo />} />
      <Route
        path="/objetos/nuevo"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <RegistrarObjeto />
          </ProtectedRoute>
        }
      />
      <Route path="/objetos/:id" element={<ObjetoDetalle />} />
      <Route
        path="/objetos/:id/entrega"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <RegistrarEntrega />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reservas"
        element={
          <ProtectedRoute allowedRoles={["Admin", "Cliente"]}>
            <Reservas />
          </ProtectedRoute>
        }
      />
      <Route
        path="/entregados"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <Entregados />
          </ProtectedRoute>
        }
      />
      <Route
        path="/gestion/*"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <div className="app-shell">
              <Topbar />
              <CrudPage
                key={activeModule}
                config={config}
                records={activeModule === "states" ? states : categories}
                setRecords={activeModule === "states" ? setStates : setCategories}
              />
              <footer className="app-footer">Findly · Administración de maestras</footer>
            </div>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<CatalogMessage title="Página no encontrada" />} />
    </Routes>
  );
}

function CatalogMessage({ title }) {
  return (
    <main className="catalog-placeholder">
      <p className="catalog-eyebrow">FINDLY · OBJETOS QUE VUELVEN</p>
      <h1>{title}</h1>
      <p>Esta sección estará disponible desde el módulo de objetos.</p>
      <Link to="/">← Volver al catálogo</Link>
    </main>
  );
}
