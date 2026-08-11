import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TrendingDown, ClipboardList, Clock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import * as customersApi from "../api/customers.api";
import * as productsApi from "../api/products.api";
import * as challansApi from "../api/challans.api";
import { AnimatedNumber } from "../components/common/AnimatedNumber";

interface Tiles {
  lowStockProducts: number;
  draftChallans: number;
  followUpsDueToday: number;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [tiles, setTiles] = useState<Tiles | null>(null);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      productsApi.listProducts({ lowStockOnly: true, limit: 1 }),
      challansApi.listChallans({ status: "DRAFT", limit: 1 }),
      customersApi.listCustomers({ followUpDueBy: today, limit: 1 }),
    ]).then(([products, challans, customers]) => {
      setTiles({
        lowStockProducts: products.meta.total,
        draftChallans: challans.meta.total,
        followUpsDueToday: customers.meta.total,
      });
    });
  }, []);

  return (
    <div>
      <h1>Welcome, {user?.name}</h1>
      <p className="dashboard-role">Role: {user?.role}</p>

      <div className="tile-grid">
        <Link to="/products" className="tile">
          <span className="tile-icon">
            <TrendingDown />
          </span>
          <AnimatedNumber value={tiles ? tiles.lowStockProducts : null} />
          <span className="tile-label">Products low on stock</span>
        </Link>
        <Link to="/challans" className="tile">
          <span className="tile-icon">
            <ClipboardList />
          </span>
          <AnimatedNumber value={tiles ? tiles.draftChallans : null} />
          <span className="tile-label">Draft challans awaiting confirmation</span>
        </Link>
        <Link to="/customers" className="tile">
          <span className="tile-icon">
            <Clock />
          </span>
          <AnimatedNumber value={tiles ? tiles.followUpsDueToday : null} />
          <span className="tile-label">Customer follow-ups due today</span>
        </Link>
      </div>
    </div>
  );
}
