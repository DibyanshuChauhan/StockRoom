import { NavLink } from "react-router-dom";

const links = [
  ["/products", "Products", "▦"],
  ["/new-order", "New order", "+"],
  ["/orders", "Orders", "≡"],
  ["/dashboard", "Dashboard", "▤"],
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">S</span>
        <span>StockRoom</span>
      </div>
      <div className="nav-caption">WORKSPACE</div>
      <nav aria-label="Main navigation">
        {links.map(([to, label, icon]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            <span className="nav-icon" aria-hidden="true">
              {icon}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-note">
        <span className="status-dot" /> Inventory workspace
      </div>
    </aside>
  );
}
