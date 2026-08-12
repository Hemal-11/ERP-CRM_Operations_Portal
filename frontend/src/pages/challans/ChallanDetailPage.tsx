import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download } from "lucide-react";
import * as challansApi from "../../api/challans.api";
import { Challan } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { canManageChallans } from "../../utils/permissions";
import { Spinner } from "../../components/common/Spinner";

export function ChallanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [challan, setChallan] = useState<Challan | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  function reload() {
    if (!id) return Promise.resolve();
    return challansApi.getChallan(id).then(setChallan);
  }

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [id]);

  async function handleConfirm() {
    if (!id) return;
    setActionError(null);
    setActing(true);
    try {
      await challansApi.confirmChallan(id);
      await reload();
      showToast("Challan confirmed — stock updated", "success");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Failed to confirm challan.";
      setActionError(message);
      showToast(message, "error");
    } finally {
      setActing(false);
    }
  }

  async function handleCancel() {
    if (!id) return;
    setActionError(null);
    setActing(true);
    try {
      await challansApi.cancelChallan(id);
      await reload();
      showToast("Challan cancelled", "info");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Failed to cancel challan.";
      setActionError(message);
      showToast(message, "error");
    } finally {
      setActing(false);
    }
  }

  async function handleDownloadInvoice() {
    if (!id || !challan) return;
    setDownloading(true);
    try {
      await challansApi.downloadInvoicePdf(id, challan.challanNumber);
    } catch {
      showToast("Failed to download invoice", "error");
    } finally {
      setDownloading(false);
    }
  }

  if (loading) return <Spinner label="Loading challan..." />;
  if (!challan) return <p>Challan not found.</p>;

  const canManage = canManageChallans(user?.role);
  const grandTotal = challan.items.reduce(
    (sum, item) => sum + Number(item.unitPriceSnapshot) * item.quantity,
    0
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{challan.challanNumber}</h1>
          <p>{challan.customer?.name}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span className={`status-badge status-${challan.status.toLowerCase()}`}>{challan.status}</span>
          <button type="button" className="btn-secondary" onClick={handleDownloadInvoice} disabled={downloading}>
            <Download size={14} style={{ marginRight: 6, verticalAlign: -2 }} />
            {downloading ? "Preparing..." : "Download Invoice"}
          </button>
        </div>
      </div>

      {canManage && challan.status === "DRAFT" && (
        <div className="form-actions">
          <button type="button" className="btn-primary" onClick={handleConfirm} disabled={acting}>
            {acting ? "Working..." : "Confirm (deduct stock)"}
          </button>
          <button type="button" className="btn-secondary" onClick={handleCancel} disabled={acting}>
            Cancel challan
          </button>
        </div>
      )}

      {canManage && challan.status === "CONFIRMED" && (
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={handleCancel} disabled={acting}>
            {acting ? "Working..." : "Cancel & restock"}
          </button>
        </div>
      )}

      {actionError && <p className="form-error">{actionError}</p>}

      <table className="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Unit price</th>
            <th>Qty</th>
            <th>Line total</th>
          </tr>
        </thead>
        <tbody>
          {challan.items.map((item) => (
            <tr key={item.id}>
              <td>{item.productNameSnapshot}</td>
              <td>{item.productSkuSnapshot}</td>
              <td>{item.unitPriceSnapshot}</td>
              <td>{item.quantity}</td>
              <td>{(Number(item.unitPriceSnapshot) * item.quantity).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="challan-summary">
        Total quantity: <strong>{challan.totalQuantity}</strong> — Total value:{" "}
        <strong>{grandTotal.toFixed(2)}</strong>
      </p>
    </div>
  );
}
