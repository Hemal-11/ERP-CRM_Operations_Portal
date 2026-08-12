import PDFDocument from "pdfkit";
import { ChallanWithRelations } from "./challan.service";

const STATUS_TITLE: Record<string, string> = {
  DRAFT: "PROFORMA INVOICE (DRAFT)",
  CONFIRMED: "TAX INVOICE",
  CANCELLED: "INVOICE (CANCELLED)",
};

const COLUMNS = [
  { label: "Product", width: 190 },
  { label: "SKU", width: 90 },
  { label: "Qty", width: 50 },
  { label: "Unit Price", width: 90 },
  { label: "Line Total", width: 90 },
];

function formatCurrency(value: number) {
  return value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function buildInvoicePdf(challan: ChallanWithRelations): PDFKit.PDFDocument {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const left = doc.page.margins.left;

  doc.fontSize(18).text("Fundsroom ERP", left, 50);
  doc.fontSize(9).fillColor("#666").text("Wholesale / Distribution Operations Portal");
  doc.fillColor("#000");

  doc
    .fontSize(14)
    .text(STATUS_TITLE[challan.status] ?? challan.status, left, 90, { align: "right" });
  doc.fontSize(10);
  doc.text(`Challan No: ${challan.challanNumber}`, { align: "right" });
  doc.text(`Date: ${challan.createdAt.toLocaleDateString("en-IN")}`, { align: "right" });
  doc.text(`Status: ${challan.status}`, { align: "right" });

  doc.moveDown(2);
  doc.fontSize(11).text("Bill To:", left);
  doc.fontSize(10);
  doc.text(challan.customer.name);
  if (challan.customer.businessName) doc.text(challan.customer.businessName);
  if (challan.customer.address) doc.text(challan.customer.address);
  doc.text(`Mobile: ${challan.customer.mobile}`);
  if (challan.customer.gstNumber) doc.text(`GSTIN: ${challan.customer.gstNumber}`);

  doc.moveDown(1.5);
  let y = doc.y;
  let x = left;
  doc.fontSize(9).font("Helvetica-Bold");
  for (const col of COLUMNS) {
    doc.text(col.label, x, y, { width: col.width, align: col.label === "Product" ? "left" : "right" });
    x += col.width;
  }
  doc.moveTo(left, y + 14).lineTo(left + COLUMNS.reduce((s, c) => s + c.width, 0), y + 14).stroke();
  doc.font("Helvetica");

  y += 22;
  for (const item of challan.items) {
    const unitPrice = Number(item.unitPriceSnapshot);
    const lineTotal = unitPrice * item.quantity;
    x = left;
    const row = [
      item.productNameSnapshot,
      item.productSkuSnapshot,
      String(item.quantity),
      formatCurrency(unitPrice),
      formatCurrency(lineTotal),
    ];
    doc.fontSize(9);
    for (let i = 0; i < COLUMNS.length; i++) {
      doc.text(row[i], x, y, { width: COLUMNS[i].width, align: i === 0 ? "left" : "right" });
      x += COLUMNS[i].width;
    }
    y += 20;
  }

  doc.moveTo(left, y + 4).lineTo(left + COLUMNS.reduce((s, c) => s + c.width, 0), y + 4).stroke();

  const grandTotal = challan.items.reduce(
    (sum, item) => sum + Number(item.unitPriceSnapshot) * item.quantity,
    0
  );

  y += 14;
  doc.fontSize(10).font("Helvetica-Bold");
  doc.text(`Total Quantity: ${challan.totalQuantity}`, left, y, { width: 300 });
  doc.text(`Grand Total: Rs. ${formatCurrency(grandTotal)}`, left + 300, y, {
    width: 160,
    align: "right",
  });
  doc.font("Helvetica");

  doc
    .fontSize(8)
    .fillColor("#888")
    .text(
      `Generated on ${new Date().toLocaleString("en-IN")} · Created by ${challan.createdBy.name}`,
      left,
      doc.page.height - 70,
      { align: "left" }
    );

  return doc;
}
