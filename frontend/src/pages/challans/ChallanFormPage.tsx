import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as challansApi from "../../api/challans.api";
import * as customersApi from "../../api/customers.api";
import * as productsApi from "../../api/products.api";
import { Customer, Product } from "../../types";
import { useToast } from "../../context/ToastContext";

interface LineItem {
  productId: string;
  quantity: string;
}

export function ChallanFormPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ productId: "", quantity: "1" }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    customersApi.listCustomers({ limit: 100 }).then((res) => setCustomers(res.data));
    productsApi.listProducts({ limit: 100 }).then((res) => setProducts(res.data));
  }, []);

  function updateItem(index: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addLine() {
    setItems((prev) => [...prev, { productId: "", quantity: "1" }]);
  }

  function removeLine(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function productFor(id: string) {
    return products.find((p) => p.id === id);
  }

  const validItems = items.filter((item) => item.productId && Number(item.quantity) > 0);
  const total = validItems.reduce((sum, item) => sum + Number(item.quantity), 0);
  const grandTotal = validItems.reduce((sum, item) => {
    const product = productFor(item.productId);
    return sum + (product ? Number(product.unitPrice) * Number(item.quantity) : 0);
  }, 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!customerId) {
      setError("Select a customer");
      return;
    }
    if (validItems.length === 0) {
      setError("Add at least one product line with a quantity");
      return;
    }

    setSubmitting(true);
    try {
      const challan = await challansApi.createChallan(
        customerId,
        validItems.map((item) => ({ productId: item.productId, quantity: Number(item.quantity) }))
      );
      showToast("Draft challan created 🧾", "success");
      navigate(`/challans/${challan.id}`);
    } catch {
      setError("Failed to create challan. Check product selections and try again.");
      showToast("Failed to create challan", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1>New challan</h1>

      <form className="entity-form" onSubmit={handleSubmit}>
        <label className="form-grid-full">
          Customer *
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Select a customer...</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.businessName ? `(${c.businessName})` : ""}
              </option>
            ))}
          </select>
        </label>

        <h2>Products</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Available stock</th>
              <th>Quantity</th>
              <th>Line total</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const product = productFor(item.productId);
              const lineTotal = product ? Number(product.unitPrice) * Number(item.quantity || 0) : 0;
              return (
                <tr key={index}>
                  <td>
                    <select
                      value={item.productId}
                      onChange={(e) => updateItem(index, { productId: e.target.value })}
                    >
                      <option value="">Select product...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{product?.currentStock ?? "-"}</td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, { quantity: e.target.value })}
                    />
                  </td>
                  <td>{lineTotal.toFixed(2)}</td>
                  <td>
                    <button type="button" className="btn-secondary" onClick={() => removeLine(index)}>
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <button type="button" className="btn-secondary" onClick={addLine}>
          Add product line
        </button>

        <p className="challan-summary">
          Total quantity: <strong>{total}</strong> — Estimated total: <strong>{grandTotal.toFixed(2)}</strong>
        </p>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : "Save as draft"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
