"use client";

/* eslint-disable @next/next/no-html-link-for-pages */
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: form.get("identifier"), password: form.get("password") }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Giriş başarısız.");
      router.replace("/admin"); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Giriş başarısız."); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><div className="login-glow"/><a className="login-brand" href="/">KÖŞEM BAR<span>MENU CONTROL</span></a><form className="login-card" onSubmit={submit}><p className="eyebrow">SECURE ACCESS</p><h1>Yönetim paneli</h1>
<p className="login-intro">İşletme hesabınızla devam edin.</p><label>Kullanıcı adı veya e-posta<input name="identifier" type="text" autoComplete="username" required maxLength={254}/></label><label>Parola<input name="password" type="password" autoComplete="current-password" required maxLength={200}/></label>
{error && <p className="form-error" role="alert">{error}</p>}<button disabled={busy}>{busy ? "Kontrol ediliyor…" : "Güvenli giriş yap"}<span>→</span></button><a className="login-back" href="/">← Müşteri menüsüne dön</a></form><p className="login-foot">Yetkisiz erişim izlenir ve kaydedilir.</p></main>;
}
