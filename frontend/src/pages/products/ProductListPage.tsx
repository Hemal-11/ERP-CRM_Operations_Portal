import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as productsApi from "../../api/products.api";
import { Product } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { canManageProducts } from "../../utils/permissions";
import { Spinner } from "../../components/common/Spinner";

export function ProductListPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    productsApi
      .listProducts({ search: search || undefined, lowStockOnly: lowStockOnly || undefined })
      .then((res) => {
        if (!cancelled) setProducts(res.data);
      })
      .catch(() => !cancelled && setError("Failed to load products"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [search, lowStockOnly]);

  return (
    <div>
      <div className="page-header">
        <h1>Products</h1>
        {canManageProducts(user?.role) && (
          <Link to="/products/new" className="btn-primary">
            Add product
          </Link>
        )}
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search by name or SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low stock only
        </label>
      </div>

      {loading && <Spinner label="Loading products..." />}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Unit price</th>
              <th>Stock</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link to={`/products/${p.id}`}>{p.name}</Link>
                </td>
                <td>{p.sku}</td>
                <td>{p.category ?? "-"}</td>
                <td>{p.unitPrice}</td>
                <td className={p.currentStock <= p.minStockAlert ? "stock-low" : undefined}>
                  {p.currentStock}
                </td>
                <td>{p.location ?? "-"}</td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6}>No products found.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
