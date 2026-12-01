import { NavLink, Outlet } from "react-router-dom";
import { repositoryMode } from "../services/repositoryFactory";

const navItems = [
  { to: "/calendario", label: "Calendario", icon: "▦" },
  { to: "/hoy", label: "Hoy", icon: "◷" },
  { to: "/clientes", label: "Clientes", icon: "♙" },
  { to: "/resumen", label: "Resumen", icon: "▥" },
];

export function AppLayout() {
  const person = localStorage.getItem("nueva-italia.staff") || "Emiliano";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand"><span className="brand-mark">NI</span><div><strong>Salón Nueva Italia</strong><small>Agenda · {person}</small></div></div>
        <div className="topbar-actions"><span className="mode-pill">{repositoryMode === "demo" ? "Modo demo" : "Firestore"}</span><button className="icon-button" aria-label="Cambiar persona" onClick={() => { localStorage.removeItem("nueva-italia.staff"); localStorage.removeItem("nueva-italia.pin-ok"); window.location.reload(); }}>↪</button></div>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
      <nav className="bottom-nav" aria-label="Navegación principal">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
