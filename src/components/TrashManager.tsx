"use client";

import { useRouter } from "next/navigation";

type Item = { id: string; deletedAt: string; translations: { locale: string; name: string }[]; category: { translations: { locale: string; name: string }[] } };
const label = (items: { locale: string; name: string }[]) => items.find((item) => item.locale === "tr")?.name ?? items[0]?.name ?? "İsimsiz";
export function TrashManager({ products }: { products: Item[] }) {
  const router = useRouter();
  async function restore(productId: string) {
    const response = await fetch("/api/admin/trash", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId }) });
    const result = await response.json();
    if (!response.ok) { window.alert(result.error ?? "Ürün geri yüklenemedi."); return; }
    router.refresh();
  }
  return <section className="panel"><div className="panel-heading"><div><span className="panel-kicker">SOFT DELETE</span><h2>Çöp kutusu</h2></div></div>{products.length ? products.map((product) => <article className="activity-row" key={product.id}><div><b>{label(product.translations)}</b><small>{label(product.category.translations)} · {new Date(product.deletedAt).toLocaleDateString("tr-TR")}</small></div><button className="subtle-button" onClick={() => restore(product.id)}>Geri yükle ↗</button></article>) : <p className="empty-admin">Çöp kutusu boş.</p>}</section>;
}
