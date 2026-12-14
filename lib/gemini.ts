export async function extractInvoice(buffer: Buffer, mimeType: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing. Add it to .env.local and restart the server.");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = `Extract the invoice fields from this document. Return ONLY valid JSON, no markdown.
Schema:
{
 "vendorName": "string",
 "invoiceNumber": "string",
 "invoiceDate": "YYYY-MM-DD or the printed date",
 "lineItems": [{"description":"string","quantity":number|null,"unitPrice":number|null,"amount":number|null}],
 "subtotal": number|null, "tax": number|null, "total": number|null
}
Do not guess missing values; use empty strings or null. Preserve the printed vendor name and invoice number exactly. Amounts must be numeric without currency symbols.`;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const response = await fetch(endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [
      { text: prompt },
      { inline_data: { mime_type: mimeType, data: buffer.toString("base64") } }
    ] }], generationConfig: { temperature: 0.1, responseMimeType: "application/json" } })
  });
  const body: any = await response.json();
  if (!response.ok) throw new Error(body?.error?.message || `Gemini request failed (${response.status})`);
  const text = body?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
  try { return JSON.parse(text); } catch { throw new Error("Gemini returned an unreadable response. Try a clearer invoice file."); }
}
