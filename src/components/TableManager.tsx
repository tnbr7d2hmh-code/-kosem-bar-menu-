"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Table = { id: string; label: string; qrCode: { token: string } | null };
export function TableManager({ initialTables }: { initialTables: Table[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/tables", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ label: data.get("label") }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Masa eklenemedi.");
      form.reset(); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Masa eklenemedi."); }
    finally { setBusy(false); }
  }
  async function deactivate(table: Table) {
    if (!window.confirm(`${table.label} masasını devre dışı bırakalım mı? QR kodu artık servis çağrısı yapamaz.`)) return;
    setError("");
    const response = await fetch(`/api/admin/tables/${table.id}`, { method: "DELETE" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { setError(body.error ?? "Masa silinemedi."); return; }
    router.refresh();
  }
  return <section className="panel table-manager"><div className="panel-heading"><div><span className="panel-kicker">MASA BAZLI QR</span><h2>Masalar</h2></div></div><form className="table-create-form" onSubmit={create}><label htmlFor="table-label">Masa adı veya numarası</label><input id="table-label" name="label" required maxLength={40} placeholder="Örn. Masa 1"/><button className="primary-button" disabled={busy}>{busy ? "Ekleniyor…" : "Masa ve QR oluştur →"}</button></form>{error && <p className="form-error" role="alert">{error}</p>}<div className="table-list">{initialTables.map((table) => <article className="table-entry" key={table.id}><div><b>{table.label}</b><small>{table.qrCode?.token.slice(0, 10)}…</small></div>{table.qrCode && <><a href={`/api/qr/${table.qrCode.token}?format=svg`} download={`${table.label}-qr.svg`}>QR indir</a><a href={`/q/${table.qrCode.token}`} target="_blank" rel="noreferrer">Önizle</a></>}<button type="button" className="danger-text" onClick={() => deactivate(table)}>Devre dışı bırak</button></article>)}{!initialTables.length && <p className="empty-admin">Henüz masa eklenmedi.</p>}</div></section>;
}
