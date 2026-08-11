import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as customersApi from "../../api/customers.api";
import { CustomerStatus, CustomerType } from "../../types";
import { useToast } from "../../context/ToastContext";
import { Spinner } from "../../components/common/Spinner";

interface FormState {
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber: string;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate: string;
  notes: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  mobile: "",
  email: "",
  businessName: "",
  gstNumber: "",
  customerType: "RETAIL",
  address: "",
  status: "LEAD",
  followUpDate: "",
  notes: "",
};

function toDateInputValue(iso: string | null | undefined) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function CustomerFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    customersApi
      .getCustomer(id)
      .then((customer) => {
        setForm({
          name: customer.name,
          mobile: customer.mobile,
          email: customer.email ?? "",
          businessName: customer.businessName ?? "",
          gstNumber: customer.gstNumber ?? "",
          customerType: customer.customerType,
          address: customer.address ?? "",
          status: customer.status,
          followUpDate: toDateInputValue(customer.followUpDate),
          notes: customer.notes ?? "",
        });
      })
      .catch(() => setError("Failed to load customer"))
      .finally(() => setLoading(false));
  }, [id]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      name: form.name,
      mobile: form.mobile,
      email: form.email || undefined,
      businessName: form.businessName || undefined,
      gstNumber: form.gstNumber || undefined,
      customerType: form.customerType,
      address: form.address || undefined,
      status: form.status,
      followUpDate: form.followUpDate || undefined,
      notes: form.notes || undefined,
    };

    try {
      const customer = id
        ? await customersApi.updateCustomer(id, payload)
        : await customersApi.createCustomer(payload);
      showToast(isEdit ? "Customer updated ✨" : "Customer added 🎉", "success");
      navigate(`/customers/${customer.id}`);
    } catch {
      setError("Failed to save customer. Check the fields and try again.");
      showToast("Failed to save customer", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner label="Loading customer..." />;

  return (
    <div>
      <h1>{isEdit ? "Edit customer" : "Add customer"}</h1>

      <form className="entity-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Name *
            <input
              required
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </label>

          <label>
            Mobile *
            <input
              required
              value={form.mobile}
              onChange={(e) => update("mobile", e.target.value)}
            />
          </label>

          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </label>

          <label>
            Business name
            <input
              value={form.businessName}
              onChange={(e) => update("businessName", e.target.value)}
            />
          </label>

          <label>
            GST number
            <input
              value={form.gstNumber}
              onChange={(e) => update("gstNumber", e.target.value)}
            />
          </label>

          <label>
            Customer type
            <select
              value={form.customerType}
              onChange={(e) => update("customerType", e.target.value as CustomerType)}
            >
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </select>
          </label>

          <label>
            Status
            <select value={form.status} onChange={(e) => update("status", e.target.value as CustomerStatus)}>
              <option value="LEAD">Lead</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>

          <label>
            Follow-up date
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) => update("followUpDate", e.target.value)}
            />
          </label>

          <label className="form-grid-full">
            Address
            <input value={form.address} onChange={(e) => update("address", e.target.value)} />
          </label>

          <label className="form-grid-full">
            Notes
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </label>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : isEdit ? "Save changes" : "Add customer"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
