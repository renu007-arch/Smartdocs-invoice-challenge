import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Supabase invoice loading error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    const invoices = (data || []).map((row) => ({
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

    return NextResponse.json(invoices);
  } catch (error) {
    console.error("Invoice API error:", error);

    return NextResponse.json(
      { error: "Unable to load invoices from database." },
      { status: 500 }
    );
  }
}
