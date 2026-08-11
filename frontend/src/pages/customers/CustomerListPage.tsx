import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as customersApi from "../../api/customers.api";
import { Customer } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { canManageCustomers } from "../../utils/permissions";
import { Spinner } from "../../components/common/Spinner";

export function CustomerListPage() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    customersApi
      .listCustomers({ search: search || undefined })
      .then((res) => {
        if (!cancelled) setCustomers(res.data);
      })
      .catch(() => !cancelled && setError("Failed to load customers"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [search]);

  return (
    <div>
      <div className="page-header">
        <h1>Customers</h1>
        {canManageCustomers(user?.role) && (
          <Link to="/customers/new" className="btn-primary">
            Add customer
          </Link>
        )}
      </div>

      <input
        type="search"
        placeholder="Search by name, mobile, or business..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="search-input"
      />

      {loading && <Spinner label="Loading customers..." />}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Business</th>
              <th>Mobile</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/customers/${c.id}`}>{c.name}</Link>
                </td>
                <td>{c.businessName ?? "-"}</td>
                <td>{c.mobile}</td>
                <td>{c.customerType}</td>
                <td>
                  <span className={`status-badge status-${c.status.toLowerCase()}`}>{c.status}</span>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan={5}>No customers found.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
