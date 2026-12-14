import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { extractInvoice } from "@/lib/gemini";
import { readInvoices, verifyInvoice, writeInvoices } from "@/lib/store";
export const runtime = "nodejs";
export const maxDuration = 60;
const allowed = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF or image invoice." }, { status: 400 });
    if (!allowed.has(file.type)) return NextResponse.json({ error: "Supported formats: PDF, PNG, JPG, JPEG and WEBP." }, { status: 400 });
    if (file.size > 50 * 1024 * 1024) return NextResponse.json({ error: "Maximum file size is 50 MB." }, { status: 400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const hash = createHash("sha256").update(buffer).digest("hex");
    const current = await readInvoices();
    const extracted = await extractInvoice(buffer, file.type);
    const invoice = verifyInvoice(extracted, hash, file.name, current);
    await writeInvoices([invoice, ...current]);
    return NextResponse.json(invoice);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Invoice processing failed." }, { status: 500 });
  }
}
