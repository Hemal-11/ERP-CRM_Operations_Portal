import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as customersApi from "../../api/customers.api";
import { Customer } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { canManageCustomers } from "../../utils/permissions";
import { Spinner } from "../../components/common/Spinner";

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const [note, setNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    if (!id) return;
    return customersApi.getCustomer(id).then(setCustomer);
  }

  useEffect(() => {
    setLoading(true);
    reload()?.finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAddFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!id || !note.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await customersApi.addFollowUp(id, note.trim(), followUpDate || undefined);
      setNote("");
      setFollowUpDate("");
      await reload();
      showToast("Follow-up added 📝", "success");
    } catch {
      setError("Failed to add follow-up note.");
      showToast("Failed to add follow-up note", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner label="Loading customer..." />;
  if (!customer) return <p>Customer not found.</p>;

  const canEdit = canManageCustomers(user?.role);

  return (
    <div>
      <div className="page-header">
        <h1>{customer.name}</h1>
        {canEdit && (
          <Link to={`/customers/${customer.id}/edit`} className="btn-primary">
            Edit
          </Link>
        )}
      </div>

      <section className="detail-grid">
        <div>
          <strong>Business</strong>
          <p>{customer.businessName ?? "-"}</p>
        </div>
        <div>
          <strong>Mobile</strong>
          <p>{customer.mobile}</p>
        </div>
        <div>
          <strong>Email</strong>
          <p>{customer.email ?? "-"}</p>
        </div>
        <div>
          <strong>GST</strong>
          <p>{customer.gstNumber ?? "-"}</p>
        </div>
        <div>
          <strong>Type</strong>
          <p>{customer.customerType}</p>
        </div>
        <div>
          <strong>Status</strong>
          <p>
            <span className={`status-badge status-${customer.status.toLowerCase()}`}>{customer.status}</span>
          </p>
        </div>
        <div>
          <strong>Follow-up date</strong>
          <p>{customer.followUpDate ? new Date(customer.followUpDate).toLocaleDateString() : "-"}</p>
        </div>
        <div>
          <strong>Address</strong>
          <p>{customer.address ?? "-"}</p>
        </div>
        <div className="form-grid-full">
          <strong>Notes</strong>
          <p>{customer.notes ?? "-"}</p>
        </div>
      </section>

      <section>
        <h2>Follow-ups</h2>
        <ul className="followup-list">
          {customer.followUps?.map((f) => (
            <li key={f.id}>
              <span>{new Date(f.createdAt).toLocaleString()}</span> — {f.note}
              {f.followUpDate && (
                <span className="followup-date">
                  {" "}
                  (next: {new Date(f.followUpDate).toLocaleDateString()})
                </span>
              )}
            </li>
          ))}
          {(!customer.followUps || customer.followUps.length === 0) && <li>No follow-ups yet.</li>}
        </ul>

        {canEdit && (
          <form className="inline-form" onSubmit={handleAddFollowUp}>
            <textarea
              rows={2}
              placeholder="Add a follow-up note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
            />
            <div className="inline-form-row">
              <label>
                Next follow-up date
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                />
              </label>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Saving..." : "Add follow-up"}
              </button>
            </div>
            {error && <p className="form-error">{error}</p>}
          </form>
        )}
      </section>
    </div>
  );
}
