import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

function initials(name?: string) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="header">
      <div />
      <div className="header-user">
        <div className="header-user-info">
          <span className="avatar-badge">{initials(user?.name)}</span>
          <span>
            {user?.name} <span className="role-badge">{user?.role}</span>
          </span>
        </div>
        <button type="button" onClick={handleLogout}>
          <LogOut size={14} style={{ marginRight: 6, verticalAlign: -2 }} />
          Log out
        </button>
      </div>
    </header>
  );
}
