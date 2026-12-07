"use client";

/* eslint-disable @next/next/no-html-link-for-pages */
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin({ adminPath }: { adminPath: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: form.get("identifier"), password: form.get("password") }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Giriş başarısız.");
      router.replace(adminPath);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Giriş başarısız.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="login-page"><a className="login-brand" href="/">Yönetim<span>GÜVENLİ GİRİŞ</span></a><form className="login-card" onSubmit={submit}><p className="eyebrow">YÖNETİCİ GİRİŞİ</p><h1>İşletme hesabı</h1>
    <p className="login-intro">Devam etmek için kullanıcı bilgilerinizi girin.</p><label>Kullanıcı adı veya e-posta<input name="identifier" type="text" autoComplete="username" required maxLength={254}/></label><label>Parola<input name="password" type="password" autoComplete="current-password" required maxLength={200}/></label>
    {error && <p className="form-error" role="alert">{error}</p>}<button disabled={busy}>{busy ? "Kontrol ediliyor…" : "Giriş yap"}<span>→</span></button><a className="login-back" href="/">Menüye dön</a></form></main>;
}
