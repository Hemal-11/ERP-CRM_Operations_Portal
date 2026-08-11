import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as challansApi from "../../api/challans.api";
import { Challan, ChallanStatus } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { canManageChallans } from "../../utils/permissions";
import { Spinner } from "../../components/common/Spinner";

export function ChallanListPage() {
  const { user } = useAuth();
  const [challans, setChallans] = useState<Challan[]>([]);
  const [status, setStatus] = useState<ChallanStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    challansApi
      .listChallans({ status: status || undefined })
      .then((res) => {
        if (!cancelled) setChallans(res.data);
      })
      .catch(() => !cancelled && setError("Failed to load challans"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status]);

  return (
    <div>
      <div className="page-header">
        <h1>Sales Challans</h1>
        {canManageChallans(user?.role) && (
          <Link to="/challans/new" className="btn-primary">
            New challan
          </Link>
        )}
      </div>

      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value as ChallanStatus | "")}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading && <Spinner label="Loading challans..." />}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Challan #</th>
              <th>Customer</th>
              <th>Total qty</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {challans.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/challans/${c.id}`}>{c.challanNumber}</Link>
                </td>
                <td>{c.customer?.name ?? "-"}</td>
                <td>{c.totalQuantity}</td>
                <td>
                  <span className={`status-badge status-${c.status.toLowerCase()}`}>{c.status}</span>
                </td>
                <td>{new Date(c.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {challans.length === 0 && (
              <tr>
                <td colSpan={5}>No challans found.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
