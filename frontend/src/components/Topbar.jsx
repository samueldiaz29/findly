export default function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark">F</span>
          <span className="brand-name">Findly</span>
          <span className="brand-tagline">Objetos que vuelven</span>
        </div>
        <div className="topbar-context"><span className="context-dot" />Panel de administración</div>
      </div>
    </header>
  );
}
