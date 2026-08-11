import { NavLink } from "react-router-dom";

// TODO: filter items by useAuth().user.role once per-module role restrictions are finalized.
const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "🏠" },
  { to: "/customers", label: "Customers", icon: "👥" },
  { to: "/products", label: "Products", icon: "📦" },
  { to: "/challans", label: "Sales Challans", icon: "🧾" },
] as const;

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-emoji">✨</span> Fundsroom ERP
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
