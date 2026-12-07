"use client";

/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Translation = { locale: string; name: string; shortDescription?: string | null; description?: string | null };
type Category = { id: string; slug: string; active: boolean; imageUrl?: string | null; translations: Translation[] };
type Product = { id: string; categoryId: string; price: string; salePrice: string | null; active: boolean; available: boolean; featured: boolean; translations: Translation[]; category: { translations: Translation[] } };
type Call = { id: string; status: "PENDING" | "IN_PROGRESS" | "COMPLETED"; createdAt: string; table: { label: string } };
type Audit = { action: string; entity: string; createdAt: string; user: string };
type Role = "SUPER_ADMIN" | "ADMIN" | "MENU_MANAGER" | "PRICE_MANAGER" | "STAFF";
type BusinessSettings = { name?: string; description?: string; logoUrl?: string; phone?: string; email?: string; website?: string; instagram?: string; facebook?: string; tiktok?: string };
type Props = { adminPath: string; user: { name: string; email: string; role: Role }; products: Product[]; categories: Category[]; calls: Call[]; audit: Audit[]; views: number; qrCodes: { id: string; token: string; scans: number; table: string | null }[]; business?: BusinessSettings };
type Tab = "overview" | "products" | "categories" | "calls" | "qr" | "settings";
const tr = (items: Translation[], locale: string) => items.find((item) => item.locale === locale)?.name ?? items.find((item) => item.locale === "tr")?.name ?? "İsimsiz";

export function AdminWorkspace({ adminPath, user, products, categories, calls: initialCalls, audit, views, qrCodes, business = {} }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [calls, setCalls] = useState(initialCalls);
  const [busy, setBusy] = useState(false);
  const isMenuManager = ["SUPER_ADMIN", "ADMIN", "MENU_MANAGER"].includes(user.role);
  const canManagePrices = ["SUPER_ADMIN", "ADMIN", "PRICE_MANAGER"].includes(user.role);
  const canManageSettings = ["SUPER_ADMIN", "ADMIN"].includes(user.role);
  const filtered = useMemo(() => products.filter((p) => tr(p.translations, "tr").toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR"))), [products, query]);

  useEffect(() => {
    if (!isMenuManager && user.role !== "STAFF") return;
    const timer = window.setInterval(async () => {
      const response = await fetch("/api/admin/staff-calls", { cache: "no-store" });
      if (response.ok) setCalls((await response.json()).map((call: Call) => ({ ...call, createdAt: new Date(call.createdAt).toISOString() })));
    }, 15000);
    return () => window.clearInterval(timer);
  }, [isMenuManager, user.role]);

  async function mutate(url: string, method: string, body?: unknown) {
    setBusy(true); setMessage("");
    try {
      const isFormData = body instanceof FormData;
      const response = await fetch(url, { method, headers: body && !isFormData ? { "content-type": "application/json" } : undefined, body: isFormData ? body : body ? JSON.stringify(body) : undefined });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "İşlem başarısız oldu.");
      setMessage("İşlem başarıyla kaydedildi."); router.refresh(); return data;
    } catch (error) { setMessage(error instanceof Error ? error.message : "İşlem başarısız oldu."); return null; }
    finally { setBusy(false); }
  }
  async function logout() { await mutate("/api/auth/logout", "POST"); router.replace(`${adminPath}/login`); router.refresh(); }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await mutate("/api/admin/settings", "PATCH", Object.fromEntries(form.entries()));
  }
  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; const data = new FormData(formElement);
    let imageUrl = data.get("imageUrl") || undefined;
    const imageFile = data.get("imageFile");
    if (imageFile instanceof File && imageFile.size > 0) {
      const uploadData = new FormData();
      uploadData.set("file", imageFile);
      const uploaded = await mutate("/api/admin/uploads/products", "POST", uploadData);
      if (!uploaded || typeof uploaded.url !== "string") return;
      imageUrl = uploaded.url;
    }
    const product = await mutate("/api/admin/products", "POST", { categoryId: data.get("categoryId"), price: Number(data.get("price")), salePrice: data.get("salePrice") ? Number(data.get("salePrice")) : null, translations: [{ locale: "tr", name: data.get("nameTr"), shortDescription: data.get("shortTr") || undefined }, { locale: "en", name: data.get("nameEn"), shortDescription: data.get("shortEn") || undefined }], ingredients: String(data.get("ingredients") ?? "").split(",").map((item) => item.trim()).filter(Boolean), allergenCodes: data.getAll("allergens"), imageUrl, featured: data.get("featured") === "on", isNew: data.get("isNew") === "on" });
    if (product) { formElement.reset(); router.refresh(); }
  }
  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; const data = new FormData(formElement);
    const result = await mutate("/api/admin/categories", "POST", { slug: data.get("slug"), imageUrl: data.get("imageUrl") || "", translations: [{ locale: "tr", name: data.get("nameTr") }, { locale: "en", name: data.get("nameEn") }] });
    if (result) { formElement.reset(); router.refresh(); }
  }
  async function editPrice(product: Product) {
    const value = window.prompt("Yeni fiyat (₺)", product.price);
    if (value === null) return;
    const price = Number(value.replace(",", "."));
    if (!Number.isFinite(price) || price < 0) { setMessage("Geçerli bir fiyat girin."); return; }
    await mutate(`/api/admin/products/${product.id}`, "PATCH", { price });
  }
  async function cloneProduct(product: Product) {
    await mutate("/api/admin/products", "POST", { categoryId: product.categoryId, price: Number(product.price), salePrice: product.salePrice ? Number(product.salePrice) : null, translations: product.translations.map(({ locale, name, shortDescription }) => ({ locale, name: `${name} (kopya)`, shortDescription: shortDescription ?? undefined })) });
  }

  const navigation: [Tab, string, string][] = [["overview", "◫", "Genel Bakış"], ["products", "◇", "Ürünler"], ["categories", "▦", "Kategoriler"], ["calls", "♧", "Garson çağrıları"], ["qr", "▧", "QR kodlar"]];
  if (canManageSettings) navigation.push(["settings", "⚙", "İşletme ayarları"]);

  return <main className="admin-layout"><aside className="admin-sidebar"><a href="/" className="admin-brand">{business.name || "İşletme"}<span>YÖNETİM</span></a><div className="admin-user">
<span className="avatar">{user.name.slice(0, 1)}</span><div><b>{user.name}</b><small>{roleLabel(user.role)}</small></div></div><nav className="admin-nav" aria-label="Yönetim menüsü">{navigation.map(([id, icon, label]) => <button key={id} onClick={() => setTab(id)} className={tab === id ? "selected" : ""}><span>{icon}</span>{label}{id === "calls" && calls.some((c) => c.status !== "COMPLETED") && <i/>}</button>)}</nav><div className="sidebar-bottom"><a href="/" target="_blank" rel="noreferrer">Menüyü görüntüle ↗</a><a href={`${adminPath}/tables`}>Masa ve QR yönetimi</a><a href={`${adminPath}/trash`}>Silinen ürünler</a><button onClick={logout}>Çıkış yap</button></div></aside>
    <section className="admin-main"><header className="admin-topbar"><div><span className="admin-greeting">{new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</span><h1>{tabTitle(tab)}</h1></div><a className="view-menu" href="/" target="_blank" rel="noreferrer">Menüyü aç ↗</a></header>{message && <div className="toast" role="status">{message}<button onClick={() => setMessage("")}>×</button></div>}
      {tab === "overview" && <><div className="welcome-panel"><div><p className="eyebrow">İŞLETME PANELİ</p><h2>Hoş geldin, {user.name.split(" ")[0]}.</h2><p>Menü, ürünler ve servis çağrıları.</p></div></div><div className="stats-grid"><Stat label="Toplam ürün" value={products.length}/><Stat label="Aktif ürün" value={products.filter((p) => p.active).length}/><Stat label="Kategori" value={categories.length}/><Stat label="Menü görüntülenme" value={views} hint="Toplam"/></div><div className="admin-columns"><section className="panel"><div className="panel-heading"><div><span className="panel-kicker">SON GÜNCELLEMELER</span><h2>Ürünler</h2></div><button className="subtle-button" onClick={() => setTab("products")}>Tümünü gör →</button></div>{products.slice(0, 5).map((product) => <div className="activity-row" key={product.id}><span className="activity-dot"/><div><b>{tr(product.translations, "tr")}</b><small>{tr(product.category.translations, "tr")}</small></div><strong>₺{Number(product.price).toLocaleString("tr-TR")}</strong></div>)}</section><section className="panel"><div className="panel-heading"><div><span className="panel-kicker">YÖNETİCİ İŞLEMLERİ</span><h2>Son hareketler</h2></div></div>{audit.length ? audit.slice(0, 5).map((entry, index) => <div className="activity-row" key={`${entry.createdAt}-${index}`}><span className="activity-dot muted"/><div><b>{entry.action} · {entry.entity}</b><small>{entry.user}</small></div><time>{new Date(entry.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</time></div>) : <p className="empty-admin">Henüz işlem kaydı yok.</p>}</section></div></>}
      {tab === "products" && <div className="admin-columns product-admin-columns"><section className="panel"><div className="panel-heading"><div><span className="panel-kicker">MENÜ KATALOĞU</span><h2>Ürünler <small>({products.length})</small></h2></div><input className="table-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ürün ara"/></div><div className="product-table">{filtered.map((product) => <div className="product-admin-row" key={product.id}><div className="product-bullet">{tr(product.translations, "tr").slice(0, 1)}</div><div className="product-row-name"><b>{tr(product.translations, "tr")}</b><small>{tr(product.category.translations, "tr")}</small></div><strong>₺{Number(product.price).toLocaleString("tr-TR")}</strong><span className={product.active && product.available ? "status-pill live" : "status-pill paused"}>{product.active ? product.available ? "Yayında" : "Stok dışı" : "Pasif"}</span><div className="row-actions">{canManagePrices && <button title="Fiyatı değiştir" onClick={() => editPrice(product)}>₺</button>}{isMenuManager && <><button title="Kopyala" onClick={() => cloneProduct(product)}>▣</button><button title="Yayını değiştir" onClick={() => mutate(`/api/admin/products/${product.id}`, "PATCH", { active: !product.active })}>{product.active ? "Ⅱ" : "▷"}</button><button title="Çöp kutusuna taşı" onClick={() => window.confirm("Ürün çöp kutusuna taşınsın mı?") && mutate(`/api/admin/products/${product.id}`, "DELETE")}>⌫</button></>}</div>
</div>)}</div></section><section className="panel form-panel"><div className="panel-heading"><div><span className="panel-kicker">YENİ KAYIT</span><h2>Ürün ekle</h2></div></div>{!isMenuManager ? <p>Bu hesapta ürün düzenleme yetkisi bulunmuyor.</p> : <form onSubmit={createProduct} className="admin-form"><label>Ürün adı · Türkçe<input name="nameTr" required maxLength={100}/></label><label>Product name · English<input name="nameEn" required maxLength={100}/></label><div className="form-two"><label>Fiyat (₺)<input name="price" type="number" min="0" step="0.01" required/></label><label>İndirimli fiyat<input name="salePrice" type="number" min="0" step="0.01"/></label></div><label>Kategori<select name="categoryId" required defaultValue=""><option value="" disabled>Kategori seçin</option>{categories.filter((c) => c.active).map((category) => <option key={category.id} value={category.id}>{tr(category.translations, "tr")}</option>)}</select></label><label>Kısa açıklama · TR<input name="shortTr" maxLength={250}/></label><label>Short description · EN<input name="shortEn" maxLength={250}/></label><label>Fotoğraf dosyası · JPG, PNG veya WebP<input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp"/></label><p className="form-note">En fazla 4 MB. Dosya seçerseniz aşağıdaki URL kullanılmaz.</p><label>Fotoğraf URL<input name="imageUrl" type="url" placeholder="https://…"/></label><label>İçerikler <small>(virgülle ayırın)</small><input name="ingredients" placeholder="Cin, limon, şurup"/></label><fieldset className="allergen-select"><legend>Alerjenler</legend>{[["GLUTEN","Gluten"],["DAIRY","Süt"],["EGGS","Yumurta"],["PEANUTS","Yer fıstığı"],["TREE_NUTS","Sert kabuklu yemiş"],["SOY","Soya"],["FISH","Balık"],["CRUSTACEANS","Kabuklu deniz ürünü"],["CELERY","Kereviz"],["MUSTARD","Hardal"],["SESAME","Susam"],["SULPHITES","Sülfit"],["LUPIN","Acı bakla"],["MOLLUSCS","Yumuşakça"]].map(([value,label]) => <label key={value}><input type="checkbox" name="allergens" value={value}/>{label}</label>)}</fieldset><div className="inline-checks"><label><input type="checkbox" name="featured"/> Öne çıkan</label><label><input type="checkbox" name="isNew"/> Yeni ürün</label></div><button className="primary-button" disabled={busy}>Ürünü kaydet <span>→</span></button></form>}</section></div>}
      {tab === "categories" && <div className="admin-columns"><section className="panel"><div className="panel-heading"><div><span className="panel-kicker">MENÜ DÜZENİ</span><h2>Kategoriler</h2></div></div>{categories.map((category) => <div className="activity-row" key={category.id}><span className="category-icon">▦</span><div><b>{tr(category.translations, "tr")}</b><small>{category.slug}</small></div><span className={category.active ? "status-pill live" : "status-pill paused"}>{category.active ? "Aktif" : "Pasif"}</span><button className="danger-text" onClick={() => window.confirm("Kategori çöp kutusuna taşınsın mı? (İçinde ürün varsa önce ürünleri taşıyın.)") && mutate(`/api/admin/categories/${category.id}`, "DELETE")}>Sil</button></div>)}</section><section className="panel form-panel"><div className="panel-heading"><div><span className="panel-kicker">KATEGORİ OLUŞTUR</span><h2>Yeni kategori</h2></div></div><form onSubmit={createCategory} className="admin-form"><label>Bağlantı anahtarı<input name="slug" placeholder="signature-cocktails" required pattern="[a-z0-9-]+"/></label><label>Kategori adı · Türkçe<input name="nameTr" required/></label><label>Category name · English<input name="nameEn" required/></label><label>Kategori görsel URL (HTTPS)<input name="imageUrl" type="url" placeholder="https://..."/></label><button className="primary-button" disabled={busy}>Kategori oluştur <span>→</span></button></form><p className="form-note">Kategoride ürün varsa silme engellenir; yanlışlıkla içerik kaybı önlenir.</p></section></div>}
      {tab === "calls" && <section className="panel"><div className="panel-heading"><div><span className="panel-kicker">SERVİS AKIŞI · 15 SANİYEDE BİR GÜNCELLENİR</span><h2>Garson çağrıları</h2></div></div>{calls.length ? calls.map((call) => <div className="activity-row call-row" key={call.id}><span className={call.status === "COMPLETED" ? "activity-dot muted" : "activity-dot"}/><div><b>{call.table.label}</b><small>{new Date(call.createdAt).toLocaleString("tr-TR")}</small></div><select value={call.status} onChange={(e) => mutate("/api/admin/staff-calls", "PATCH", { id: call.id, status: e.target.value })}><option value="PENDING">Bekliyor</option><option value="IN_PROGRESS">İlgileniliyor</option><option value="COMPLETED">Tamamlandı</option></select></div>) : <p className="empty-admin">Henüz garson çağrısı yok.</p>}</section>}
      {tab === "qr" && <section className="panel qr-panel"><div className="panel-heading"><div><span className="panel-kicker">MASA MENÜ BAĞLANTILARI</span><h2>QR kodlar</h2></div></div><p>QR bağlantılarını yazdırıp masalarınıza yerleştirin. Her tarama istatistiklere kaydedilir.</p><div className="qr-grid">{qrCodes.map((code) => <article className="qr-card" key={code.id}><img src={`/api/qr/${code.token}`} alt={`${code.table ?? "Genel menü"} QR kodu`}/><b>{code.table ?? "Genel menü"}</b><small>{code.scans} tarama</small><a href={`/api/qr/${code.token}?format=svg`} download={`${code.table ?? "menu"}-qr.svg`}>SVG indir ↗</a><a href={`/q/${code.token}`} target="_blank">Bağlantıyı aç ↗</a></article>)}</div>{!qrCodes.length && <p>QR bağlantısı henüz yok.</p>}</section>}
      {tab === "settings" && canManageSettings && <section className="panel form-panel business-settings"><div className="panel-heading"><div><span className="panel-kicker">MENÜDE GÖRÜNEN İŞLETME BİLGİLERİ</span><h2>İşletme ve iletişim</h2></div></div><form key={JSON.stringify(business)} onSubmit={saveSettings} className="admin-form"><label>İşletme adı<input name="name" required maxLength={100} defaultValue={business.name ?? "Köşem Bar"}/></label><label>Menü açıklaması<input name="description" maxLength={500} defaultValue={business.description ?? ""}/></label><label>Logo URL (HTTPS)<input name="logoUrl" type="url" placeholder="https://..." defaultValue={business.logoUrl ?? ""}/></label><label>Telefon<input name="phone" type="tel" maxLength={40} defaultValue={business.phone ?? ""}/></label><label>E-posta<input name="email" type="email" maxLength={254} defaultValue={business.email ?? ""}/></label><label>Web sitesi (HTTPS)<input name="website" type="url" placeholder="https://..." defaultValue={business.website ?? ""}/></label><label>Instagram bağlantısı<input name="instagram" type="url" placeholder="https://instagram.com/..." defaultValue={business.instagram ?? ""}/></label><label>Facebook bağlantısı<input name="facebook" type="url" placeholder="https://facebook.com/..." defaultValue={business.facebook ?? ""}/></label><label>TikTok bağlantısı<input name="tiktok" type="url" placeholder="https://tiktok.com/..." defaultValue={business.tiktok ?? ""}/></label><button className="primary-button" disabled={busy}>Ayarları kaydet <span>→</span></button></form></section>}
    </section></main>;
}
function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) { return <article className="stat-card"><span>{label}</span><strong>{value.toLocaleString("tr-TR")}</strong><small>{hint ?? "Güncel"}</small></article>; }
function roleLabel(role: Role) { return ({ SUPER_ADMIN: "Super Admin", ADMIN: "Admin", MENU_MANAGER: "Menü yöneticisi", PRICE_MANAGER: "Fiyat yöneticisi", STAFF: "Personel" })[role]; }
function tabTitle(tab: Tab) { return ({ overview: "Genel bakış", products: "Ürün yönetimi", categories: "Kategori yönetimi", calls: "Garson çağrıları", qr: "QR kodlar", settings: "İşletme ayarları" })[tab]; }
