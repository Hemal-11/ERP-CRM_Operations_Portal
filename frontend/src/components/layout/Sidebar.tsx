import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, Package, FileText } from "lucide-react";

// TODO: filter items by useAuth().user.role once per-module role restrictions are finalized.
const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/products", label: "Products", icon: Package },
  { to: "/challans", label: "Sales Challans", icon: FileText },
] as const;

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-mark">FR</span>
        Fundsroom ERP
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
            >
              <Icon className="nav-icon" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
