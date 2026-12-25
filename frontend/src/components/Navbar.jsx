import { useLocation } from "react-router-dom";

const titles = {
  "/products": ["Products", "Manage your inventory and catalog"],
  "/new-order": ["New order", "Build and submit a customer order"],
  "/orders": ["Orders", "Review orders and update their status"],
  "/dashboard": ["Dashboard", "A quick view of sales and stock"],
};

export default function Navbar() {
  const location = useLocation();
  const [title, subtitle] = titles[location.pathname] || titles["/products"];
  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{title}</div>
        <div className="topbar-subtitle">{subtitle}</div>
      </div>
      <div className="user-badge" title="StockRoom user">
        SR
      </div>
    </header>
  );
}
