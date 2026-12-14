"use client";

import { useEffect, useMemo, useState } from "react";

type Item = {
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
};

type Invoice = {
  id: string;
  vendorName: string;
  invoiceNumber: string;
  invoiceDate: string;
  lineItems: Item[];
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  status: string;
  alerts: string[];
  fileName: string;
  createdAt: string;
};

type Tab = "Dashboard" | "Invoices" | "Verification";

const money = (n: number | null) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(n);

export default function Home() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("Dashboard");

  async function refresh() {
    try {
      const r = await fetch("/api/invoices", {
        cache: "no-store",
      });

      if (!r.ok) throw new Error("Unable to load invoices");

      const data = await r.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      setMessage("Unable to load invoices. Please refresh.");
    }
  }

  function exportJson() {
    if (rows.length === 0) {
      setMessage("No invoices available to export.");
      return;
    }

    const json = JSON.stringify(rows, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "smartdocs-invoices.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(`Successfully exported ${rows.length} invoice record(s).`);
  }

  useEffect(() => {
    void refresh();
  }, []);

  const stats = useMemo(
    () => ({
      count: rows.length,
      total: rows.reduce((s, x) => s + (x.total || 0), 0),
      duplicates: rows.filter(
        (x) => x.status?.toLowerCase() === "duplicate"
      ).length,
      reviews: rows.filter(
        (x) => x.status?.toLowerCase() === "review"
      ).length,
      verified: rows.filter(
        (x) => x.status?.toLowerCase() === "verified"
      ).length,
    }),
    [rows]
  );

  const verificationRows = rows.filter(
    (x) =>
      x.alerts?.length > 0 ||
      ["review", "duplicate", "verified"].includes(
        x.status?.toLowerCase()
      )
  );

  async function upload() {
    if (!file) {
      setMessage("Please choose an invoice file first.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setMessage("File size must be below 50 MB.");
      return;
    }

    setBusy(true);
    setMessage("Uploading and extracting invoice with Gemini 2.5 Flash...");

    const fd = new FormData();
    fd.append("file", file);

    try {
      const r = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });

      const data = await r.json();

      if (!r.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setMessage(
        `${data.status}: ${data.vendorName || "Invoice"} · ${
          data.invoiceNumber || "No invoice number"
        }`
      );

      setFile(null);

      const input = document.getElementById(
        "invoice-file"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      await refresh();
      setSelected(data);
    } catch (e: unknown) {
      setMessage(
        e instanceof Error ? e.message : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  function openInvoice(invoice: Invoice) {
    setSelected(invoice);
  }

  function renderTable(data: Invoice[]) {
    return (
      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>VENDOR</th>
              <th>INVOICE NO.</th>
              <th>DATE</th>
              <th>TOTAL</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty">
                  No invoices found.
                </td>
              </tr>
            ) : (
              data.map((x) => (
                <tr key={x.id}>
                  <td>
                    <b>{x.vendorName || "Missing vendor"}</b>
                    <small className="sub">{x.fileName}</small>
                  </td>

                  <td>{x.invoiceNumber || "—"}</td>
                  <td>{x.invoiceDate || "—"}</td>

                  <td>
                    <b>{money(x.total)}</b>
                  </td>

                  <td>
                    <span
                      className={`status ${(x.status || "review").toLowerCase()}`}
                    >
                      {x.status || "Review"}
                    </span>
                  </td>

                  <td>
                    <button
                      className="view"
                      onClick={() => openInvoice(x)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <main className="shell">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <span className="brandIcon">S</span>
          <div>
            <b>SmartDocs</b>
            <small>INVOICE INTELLIGENCE</small>
          </div>
        </div>

        <nav>
          {(["Dashboard", "Invoices", "Verification"] as Tab[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                className={`nav ${activeTab === tab ? "active" : ""}`}
                onClick={() => {
                  setActiveTab(tab);
                  setSelected(null);
                  setMessage("");
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  border: "none",
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                {tab === "Dashboard"
                  ? "▦"
                  : tab === "Invoices"
                  ? "▤"
                  : "◈"}
                {"　"}
                {tab}
              </button>
            )
          )}
        </nav>

        <div className="sideFoot">
          <span className="dot" /> Local workspace
          <small>No account required</small>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <section className="content">

        <header>
          <div>
            <div className="eyebrow">
              WORKSPACE / {activeTab.toUpperCase()}
            </div>

            <h1>
              {activeTab === "Dashboard"
                ? "Invoice Dashboard"
                : activeTab === "Invoices"
                ? "All Invoices"
                : "Invoice Verification"}
            </h1>

            <p>
              {activeTab === "Dashboard"
                ? "Upload, extract and verify invoices in one place."
                : activeTab === "Invoices"
                ? "View and manage all processed invoices."
                : "Review invoice status, tax calculations and verification alerts."}
            </p>
          </div>

          <div className="avatar">SD</div>
        </header>

        {/* DASHBOARD */}

        {activeTab === "Dashboard" && (
          <>
            <section className="stats">

              <article>
                <span>Total invoices</span>
                <strong>{stats.count}</strong>
                <small>Processed documents</small>
              </article>

              <article>
                <span>Total invoice value</span>
                <strong>{money(stats.total)}</strong>
                <small>Across all processed invoices</small>
              </article>

              <article>
                <span>Needs review</span>
                <strong>{stats.reviews}</strong>
                <small>Missing fields or mismatches</small>
              </article>

              <article>
                <span>Duplicates</span>
                <strong>{stats.duplicates}</strong>
                <small>Potential duplicate documents</small>
              </article>

            </section>

            <section className="uploadPanel">

              <div className="panelHead">
                <div>
                  <h2>Upload invoice</h2>
                  <p>
                    PDF or image · Up to 50 MB · Gemini 2.5 Flash extraction
                  </p>
                </div>

                <span className="aiTag">✦ AI POWERED</span>
              </div>

              <label
                className="drop"
                htmlFor="invoice-file"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();

                  const dropped = e.dataTransfer.files?.[0];

                  if (dropped) setFile(dropped);
                }}
              >
                <span className="uploadIcon">↑</span>

                <b>
                  {file ? file.name : "Choose an invoice file"}
                </b>

                <small>
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                    : "Drag and drop is supported by your browser, or browse files"}
                </small>

                <input
                  id="invoice-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    setFile(e.target.files?.[0] || null)
                  }
                />
              </label>

              <div className="uploadActions">
                <span>Supported: PDF, PNG, JPG, WEBP</span>

                <button onClick={upload} disabled={busy}>
                  {busy ? "Processing..." : "Scan invoice →"}
                </button>
              </div>

              {message && (
                <div className="message">{message}</div>
              )}

            </section>

            <section className="tablePanel">

              <div className="panelHead">
                <div>
                  <h2>Recent invoices</h2>
                  <p>Extracted fields and verification status</p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="secondary" onClick={exportJson} disabled={rows.length === 0}>
                    ↓ Export JSON
                  </button>
                  <button className="secondary" onClick={refresh}>
                    ↻ Refresh
                  </button>
                </div>
              </div>

              {renderTable(rows.slice(0, 5))}

              <button
                className="secondary"
                onClick={() => setActiveTab("Invoices")}
                style={{ marginTop: 16 }}
              >
                View all invoices →
              </button>

            </section>
          </>
        )}

        {/* INVOICES PAGE */}

        {activeTab === "Invoices" && (
          <section className="tablePanel">

            <div className="panelHead">
              <div>
                <h2>All Processed Invoices</h2>
                <p>
                  Total records: {rows.length}
                </p>
              </div>

              <button className="secondary" onClick={refresh}>
                ↻ Refresh
              </button>
            </div>

            {renderTable(rows)}

          </section>
        )}

        {/* VERIFICATION PAGE */}

        {activeTab === "Verification" && (
          <>
            <section className="stats">

              <article>
                <span>Total verified</span>
                <strong>{stats.verified}</strong>
                <small>Successfully verified records</small>
              </article>

              <article>
                <span>Needs review</span>
                <strong>{stats.reviews}</strong>
                <small>Invoices requiring attention</small>
              </article>

              <article>
                <span>Duplicates</span>
                <strong>{stats.duplicates}</strong>
                <small>Potential duplicate records</small>
              </article>

              <article>
                <span>Total processed</span>
                <strong>{stats.count}</strong>
                <small>All uploaded invoices</small>
              </article>

            </section>

            <section className="tablePanel">

              <div className="panelHead">
                <div>
                  <h2>Verification Results</h2>
                  <p>
                    Invoice validation and tax discrepancy checks
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="secondary" onClick={exportJson} disabled={rows.length === 0}>
                    ↓ Export JSON
                  </button>
                  <button className="secondary" onClick={refresh}>
                    ↻ Refresh
                  </button>
                </div>
              </div>

              {verificationRows.length === 0 ? (
                <p className="empty">
                  No verification records available yet.
                </p>
              ) : (
                renderTable(verificationRows)
              )}

            </section>

            <section className="tablePanel">
              <h2>Verification Alerts</h2>

              {rows.filter((x) => x.alerts?.length > 0).length === 0 ? (
                <p className="good">
                  No verification alerts.
                </p>
              ) : (
                rows
                  .filter((x) => x.alerts?.length > 0)
                  .map((x) => (
                    <div key={x.id} className="message">
                      <b>{x.vendorName}</b>
                      <ul className="alerts">
                        {x.alerts.map((alert, i) => (
                          <li key={i}>{alert}</li>
                        ))}
                      </ul>

                      <button
                        className="view"
                        onClick={() => openInvoice(x)}
                      >
                        View details
                      </button>
                    </div>
                  ))
              )}
            </section>
          </>
        )}

        <footer>
          SmartDocs Invoice · Gemini extraction assists review;
          verify financial records before approval.
        </footer>

      </section>

      {/* INVOICE DETAILS MODAL */}

      {selected && (
        <div
          className="overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modalTop">
              <div>
                <span
                  className={`status ${(selected.status || "review").toLowerCase()}`}
                >
                  {selected.status || "Review"}
                </span>

                <h2>
                  {selected.vendorName || "Invoice details"}
                </h2>

                <p>{selected.fileName}</p>
              </div>

              <button
                className="close"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>

            <div className="detailGrid">

              <div>
                <small>Invoice number</small>
                <b>{selected.invoiceNumber || "—"}</b>
              </div>

              <div>
                <small>Invoice date</small>
                <b>{selected.invoiceDate || "—"}</b>
              </div>

              <div>
                <small>Subtotal</small>
                <b>{money(selected.subtotal)}</b>
              </div>

              <div>
                <small>Tax</small>
                <b>{money(selected.tax)}</b>
              </div>

              <div>
                <small>Total</small>
                <b>{money(selected.total)}</b>
              </div>

            </div>

            <h3>Line items</h3>

            <div className="items">
              {selected.lineItems?.length ? (
                selected.lineItems.map((it, i) => (
                  <div key={i}>
                    <span>{it.description}</span>
                    <b>{money(it.amount)}</b>
                  </div>
                ))
              ) : (
                <p>No line items extracted.</p>
              )}
            </div>

            <h3>Verification alerts</h3>

            {selected.alerts?.length ? (
              <ul className="alerts">
                {selected.alerts.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            ) : (
              <p className="good">
                No verification alerts.
              </p>
            )}

          </div>
        </div>
      )}

    </main>
  );
}
