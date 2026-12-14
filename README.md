# SmartDocs Invoice Dashboard

A no-login invoice dashboard built with Next.js. It opens directly to the dashboard and supports PDF/image upload, Gemini 2.5 Flash extraction, duplicate detection, and verification alerts.

## Requirements
- Node.js 20.9+
- Google AI Studio Gemini API key

## Run locally
1. Extract the ZIP.
2. Open the project folder in VS Code.
3. Open Terminal and run:
   ```bash
   npm install
   ```
4. Copy `.env.example` to `.env.local`.
5. Open `.env.local` and add your key:
   ```env
   GEMINI_API_KEY=PASTE_YOUR_GEMINI_API_KEY
   GEMINI_MODEL=gemini-2.5-flash
   ```
6. Start:
   ```bash
   npm run dev
   ```
7. Open http://localhost:3000

No login page or credentials are required.

## Features
- Direct dashboard access.
- Upload PDF, PNG, JPG/JPEG and WEBP invoices (maximum 50 MB).
- Gemini 2.5 Flash extracts vendor name, invoice number/date, line items, subtotal, tax and total.
- Duplicate checks by SHA-256 file hash and normalized vendor + invoice number.
- Verification alerts for missing fields and subtotal + tax != total.
- Invoice list, totals, status summary and invoice detail view.
- Local JSON persistence in `data/invoices.json`.

## Test
Run:
```bash
npm test
```
The test suite checks five sample invoice records plus duplicate, mismatch and missing-field cases. These are automated verification tests using sample data; they are not five live Gemini extraction tests. For live end-to-end testing, configure the Gemini API key and upload five real sample invoices.

## Notes
- The Gemini key is used only by the server route; do not put it in a `NEXT_PUBLIC_` variable.
- This starter stores extracted invoice metadata locally in `data/invoices.json`. It is intended for local development/demo use, not multi-user production deployment.
- For production, use a managed database and private object storage. Do not rely on local JSON storage on serverless hosting.
- AI extraction can make mistakes. Review extracted values against the source invoice before approving payment.
