import "server-only";
import { supabase } from "@/lib/supabase";

export type LineItem = {
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
};

export type Invoice = {
  id: string;
  vendorName: string;
  invoiceNumber: string;
  invoiceDate: string;
  lineItems: LineItem[];
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  status: "Verified" | "Review" | "Duplicate";
  alerts: string[];
  fileName: string;
  fileHash: string;
  createdAt: string;
};

export async function readInvoices(): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((row: any): Invoice => ({
    id: row.id,
    vendorName: row.vendor_name || "",
    invoiceNumber: row.invoice_number || "",
    invoiceDate: row.invoice_date || "",
    lineItems: row.line_items || [],
    subtotal: row.subtotal === null ? null : Number(row.subtotal),
    tax: row.tax === null ? null : Number(row.tax),
    total: row.total === null ? null : Number(row.total),
    status: row.status,
    alerts: row.alerts || [],
    fileName: row.file_name || "",
    fileHash: row.file_hash || "",
    createdAt: row.created_at,
  }));
}

export async function writeInvoices(rows: Invoice[]) {
  if (rows.length === 0) return;

  const records = rows.map((invoice) => ({
    id: invoice.id,
    vendor_name: invoice.vendorName,
    invoice_number: invoice.invoiceNumber,
    invoice_date: invoice.invoiceDate,
    line_items: invoice.lineItems,
    subtotal: invoice.subtotal,
    tax: invoice.tax,
    total: invoice.total,
    status: invoice.status,
    alerts: invoice.alerts,
    file_name: invoice.fileName,
    file_hash: invoice.fileHash,
    created_at: invoice.createdAt,
  }));

  const { error } = await supabase
    .from("invoices")
    .upsert(records, { onConflict: "id" });

  if (error) throw new Error(error.message);
}

export function verifyInvoice(
  data: any,
  fileHash: string,
  fileName: string,
  existing: Invoice[]
): Invoice {
  const alerts: string[] = [];

  const vendorName = String(data.vendorName || "").trim();
  const invoiceNumber = String(data.invoiceNumber || "").trim();
  const invoiceDate = String(data.invoiceDate || "").trim();

  const subtotal = num(data.subtotal);
  const tax = num(data.tax);
  const total = num(data.total);

  const lineItems = Array.isArray(data.lineItems)
    ? data.lineItems.map((x: any) => ({
        description: String(x.description || "Unspecified item"),
        quantity: num(x.quantity),
        unitPrice: num(x.unitPrice),
        amount: num(x.amount),
      }))
    : [];

  if (!vendorName) alerts.push("Vendor name is missing.");
  if (!invoiceNumber) alerts.push("Invoice number is missing.");
  if (!invoiceDate) alerts.push("Invoice date is missing.");
  if (total === null) alerts.push("Invoice total is missing.");

  if (
    subtotal !== null &&
    tax !== null &&
    total !== null &&
    Math.abs(subtotal + tax - total) > 0.02
  ) {
    alerts.push("Subtotal + tax does not match total.");
  }

  const duplicate = existing.some(
    (x) =>
      x.fileHash === fileHash ||
      (norm(x.vendorName) === norm(vendorName) &&
        norm(x.invoiceNumber) === norm(invoiceNumber) &&
        !!invoiceNumber)
  );

  if (duplicate) {
    alerts.push(
      "Possible duplicate invoice: matching file or vendor + invoice number."
    );
  }

  const status = duplicate
    ? "Duplicate"
    : alerts.length
      ? "Review"
      : "Verified";

  return {
    id: crypto.randomUUID(),
    vendorName,
    invoiceNumber,
    invoiceDate,
    lineItems,
    subtotal,
    tax,
    total,
    status,
    alerts,
    fileName,
    fileHash,
    createdAt: new Date().toISOString(),
  };
}

function num(value: any): number | null {
  if (value === null || value === undefined || value === "") return null;

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function norm(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}
