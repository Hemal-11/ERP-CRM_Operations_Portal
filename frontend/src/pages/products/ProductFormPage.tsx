import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as productsApi from "../../api/products.api";
import { StockMovement } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { canManageProducts } from "../../utils/permissions";
import { Spinner } from "../../components/common/Spinner";

interface FormState {
  name: string;
  sku: string;
  category: string;
  unitPrice: string;
  currentStock: string;
  minStockAlert: string;
  location: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  sku: "",
  category: "",
  unitPrice: "",
  currentStock: "0",
  minStockAlert: "0",
  location: "",
};

export function ProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = canManageProducts(user?.role);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustType, setAdjustType] = useState<"IN" | "OUT">("IN");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState(false);

  function loadProduct() {
    if (!id) return Promise.resolve();
    return productsApi.getProduct(id).then((product) => {
      setForm({
        name: product.name,
        sku: product.sku,
        category: product.category ?? "",
        unitPrice: product.unitPrice,
        currentStock: String(product.currentStock),
        minStockAlert: String(product.minStockAlert),
        location: product.location ?? "",
      });
    });
  }

  function loadMovements() {
    if (!id) return;
    productsApi.listStockMovements(id).then(setMovements);
  }

  useEffect(() => {
    setLoading(true);
    Promise.resolve(loadProduct())
      .catch(() => setError("Failed to load product"))
      .finally(() => setLoading(false));
    loadMovements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      sku: form.sku,
      category: form.category || undefined,
      unitPrice: Number(form.unitPrice),
      minStockAlert: Number(form.minStockAlert),
      location: form.location || undefined,
      ...(isEdit ? {} : { currentStock: Number(form.currentStock) }),
    };

    try {
      const product = id
        ? await productsApi.updateProduct(id, payload)
        : await productsApi.createProduct(payload);
      showToast(isEdit ? "Product updated ✨" : "Product added 📦", "success");
      navigate(`/products/${product.id}`);
    } catch {
      setError("Failed to save product. Check the fields (SKU must be unique) and try again.");
      showToast("Failed to save product", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdjustStock(e: FormEvent) {
    e.preventDefault();
    if (!id || !adjustQty || !adjustReason.trim()) return;
    setAdjustError(null);
    setAdjusting(true);
    try {
      await productsApi.createStockMovement(id, {
        quantityChanged: Number(adjustQty),
        movementType: adjustType,
        reason: adjustReason.trim(),
      });
      setAdjustQty("");
      setAdjustReason("");
      await Promise.all([loadProduct(), loadMovements()]);
      showToast("Stock movement recorded 📊", "success");
    } catch {
      setAdjustError("Adjustment failed (insufficient stock for an OUT movement?).");
      showToast("Stock adjustment failed", "error");
    } finally {
      setAdjusting(false);
    }
  }

  if (loading) return <Spinner label="Loading product..." />;

  return (
    <div>
      <h1>{isEdit ? "Edit product" : "Add product"}</h1>

      <form className="entity-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Name *
            <input required value={form.name} onChange={(e) => update("name", e.target.value)} disabled={!canManage} />
          </label>

          <label>
            SKU / code *
            <input required value={form.sku} onChange={(e) => update("sku", e.target.value)} disabled={!canManage} />
          </label>

          <label>
            Category
            <input value={form.category} onChange={(e) => update("category", e.target.value)} disabled={!canManage} />
          </label>

          <label>
            Unit price *
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.unitPrice}
              onChange={(e) => update("unitPrice", e.target.value)}
              disabled={!canManage}
            />
          </label>

          <label>
            Current stock {isEdit && "(use stock adjustment below to change)"}
            <input
              type="number"
              min="0"
              value={form.currentStock}
              onChange={(e) => update("currentStock", e.target.value)}
              disabled={!canManage || isEdit}
            />
          </label>

          <label>
            Minimum stock alert
            <input
              type="number"
              min="0"
              value={form.minStockAlert}
              onChange={(e) => update("minStockAlert", e.target.value)}
              disabled={!canManage}
            />
          </label>

          <label>
            Location / warehouse
            <input value={form.location} onChange={(e) => update("location", e.target.value)} disabled={!canManage} />
          </label>
        </div>

        {error && <p className="form-error">{error}</p>}

        {canManage && (
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : isEdit ? "Save changes" : "Add product"}
            </button>
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
              Cancel
            </button>
          </div>
        )}
      </form>

      {isEdit && (
        <section>
          <h2>Stock movements</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Qty</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id}>
                  <td>{new Date(m.createdAt).toLocaleString()}</td>
                  <td>{m.movementType}</td>
                  <td>{m.quantityChanged}</td>
                  <td>{m.reason}</td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={4}>No stock movements yet.</td>
                </tr>
              )}
            </tbody>
          </table>

          {canManage && (
            <form className="inline-form" onSubmit={handleAdjustStock}>
              <div className="inline-form-row">
                <label>
                  Type
                  <select value={adjustType} onChange={(e) => setAdjustType(e.target.value as "IN" | "OUT")}>
                    <option value="IN">IN</option>
                    <option value="OUT">OUT</option>
                  </select>
                </label>
                <label>
                  Quantity
                  <input
                    type="number"
                    min="1"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Reason
                  <input
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="e.g. Stock count correction"
                    required
                  />
                </label>
                <button type="submit" className="btn-primary" disabled={adjusting}>
                  {adjusting ? "Saving..." : "Record movement"}
                </button>
              </div>
              {adjustError && <p className="form-error">{adjustError}</p>}
            </form>
          )}
        </section>
      )}
    </div>
  );
}
