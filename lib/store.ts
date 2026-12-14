import fs from "node:fs/promises";
import path from "node:path";
export type LineItem = { description: string; quantity: number | null; unitPrice: number | null; amount: number | null };
export type Invoice = {
  id: string; vendorName: string; invoiceNumber: string; invoiceDate: string;
  lineItems: LineItem[]; subtotal: number | null; tax: number | null; total: number | null;
  status: "Verified" | "Review" | "Duplicate"; alerts: string[]; fileName: string;
  fileHash: string; createdAt: string;
};
const file = path.join(process.cwd(), "data", "invoices.json");
export async function readInvoices(): Promise<Invoice[]> {
  try { return JSON.parse(await fs.readFile(file, "utf8")) as Invoice[]; }
  catch { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, "[]"); return []; }
}
export async function writeInvoices(rows: Invoice[]) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(rows, null, 2));
}
export function verifyInvoice(data: any, fileHash: string, fileName: string, existing: Invoice[]): Invoice {
  const alerts: string[] = [];
  const vendorName = String(data.vendorName || "").trim();
  const invoiceNumber = String(data.invoiceNumber || "").trim();
  const invoiceDate = String(data.invoiceDate || "").trim();
  const subtotal = num(data.subtotal), tax = num(data.tax), total = num(data.total);
  const lineItems = Array.isArray(data.lineItems) ? data.lineItems.map((x: any) => ({
    description: String(x.description || "Unspecified item"),
    quantity: num(x.quantity), unitPrice: num(x.unitPrice), amount: num(x.amount)
  })) : [];
  if (!vendorName) alerts.push("Vendor name is missing.");
  if (!invoiceNumber) alerts.push("Invoice number is missing.");
  if (!invoiceDate) alerts.push("Invoice date is missing.");
  if (total === null) alerts.push("Invoice total is missing.");
  if (subtotal !== null && tax !== null && total !== null && Math.abs(subtotal + tax - total) > 0.02)
    alerts.push("Subtotal + tax does not match total.");
  const duplicate = existing.some(x => x.fileHash === fileHash ||
    (norm(x.vendorName) === norm(vendorName) && norm(x.invoiceNumber) === norm(invoiceNumber) && !!invoiceNumber));
  if (duplicate) alerts.push("Possible duplicate invoice: matching file or vendor + invoice number.");
  const status = duplicate ? "Duplicate" : alerts.length ? "Review" : "Verified";
  return { id: crypto.randomUUID(), vendorName, invoiceNumber, invoiceDate, lineItems,
    subtotal, tax, total, status, alerts, fileName, fileHash, createdAt: new Date().toISOString() };
}
function num(v: any): number | null { if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function norm(v: string) { return v.toLowerCase().replace(/[^a-z0-9]/g, ""); }
