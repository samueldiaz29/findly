import { useState } from "react";
import Topbar from "./components/Topbar";
import CrudPage from "./components/CrudPage";
import LoginPage from "./components/LoginPage";
import { useAuth } from "./components/useAuth";
import ObjetosCatalogo from "./components/ObjetosCatalogo";
import RegistrarObjeto from "./components/RegistrarObjeto";
import { Link, Route, Routes, useParams } from "react-router-dom";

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
  const { isAuthenticated } = useAuth();
  const [activeModule, setActiveModule] = useState("states");
  const [states, setStates] = useState([]);
  const [categories, setCategories] = useState([]);

  const config = {
    ...(activeModule === "states" ? stateConfig : categoryConfig),
    onSwitch: setActiveModule,
  };

  if (!isAuthenticated) return <LoginPage />;

  return (
    <Routes>
      <Route path="/" element={<ObjetosCatalogo />} />
      <Route path="/objetos" element={<ObjetosCatalogo />} />
      <Route path="/objetos/nuevo" element={<RegistrarObjeto />} />
      <Route path="/objetos/:id" element={<ObjetoDetail />} />
      <Route path="/gestion/*" element={<div className="app-shell"><Topbar /><CrudPage key={activeModule} config={config} records={activeModule === "states" ? states : categories} setRecords={activeModule === "states" ? setStates : setCategories} /><footer className="app-footer">Findly · Administración de maestras</footer></div>} />
      <Route path="*" element={<CatalogMessage title="Página no encontrada" />} />
    </Routes>
  );
}

function CatalogMessage({ title }) {
  return <main className="catalog-placeholder"><p className="catalog-eyebrow">FINDLY · OBJETOS QUE VUELVEN</p><h1>{title}</h1><p>Esta sección estará disponible desde el módulo de objetos.</p><Link to="/">← Volver al catálogo</Link></main>;
}

function ObjetoDetail() {
  const { id } = useParams();
  return <CatalogMessage title={`Detalle del objeto ${id}`} />;
}
