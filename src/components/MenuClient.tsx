"use client";

import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";

type Translation = { locale: string; name: string; shortDescription: string | null; description: string | null };
type Category = { id: string; translations: { locale: string; name: string }[] };
type Product = { id: string; price: string; salePrice: string | null; currency: string; imageUrl: string | null; active: boolean; available: boolean; featured: boolean; isNew: boolean; abv: string | null; volumeMl: number | null; calories: number | null; crossContact: string | null; vegan: boolean; vegetarian: boolean; nonAlcoholic: boolean; categoryId: string; translations: Translation[]; ingredients: { ingredient: { name: string } }[]; allergens: { allergen: { code: string } }[] };
type Props = { businessName: string; description: string; categories: Category[]; products: Product[]; language: "tr" | "en"; tableToken: string | null; closed: boolean; connectionError?: boolean };
const allergenNames: Record<string, { tr: string; en: string }> = { GLUTEN: { tr: "Gluten içeren tahıllar", en: "Gluten cereals" }, DAIRY: { tr: "Süt ürünleri", en: "Dairy" }, EGGS: { tr: "Yumurta", en: "Eggs" }, PEANUTS: { tr: "Yer fıstığı", en: "Peanuts" }, TREE_NUTS: { tr: "Sert kabuklu yemişler", en: "Tree nuts" }, SOY: { tr: "Soya", en: "Soy" }, FISH: { tr: "Balık", en: "Fish" }, CRUSTACEANS: { tr: "Kabuklu deniz ürünleri", en: "Crustaceans" }, CELERY: { tr: "Kereviz", en: "Celery" }, MUSTARD: { tr: "Hardal", en: "Mustard" }, SESAME: { tr: "Susam", en: "Sesame" }, SULPHITES: { tr: "Sülfitler", en: "Sulphites" }, LUPIN: { tr: "Acı bakla", en: "Lupin" }, MOLLUSCS: { tr: "Yumuşakçalar", en: "Molluscs" } };

export function MenuClient({ businessName, description, categories, products, language: initialLanguage, tableToken, closed, connectionError = false }: Props) {
  const [language, setLanguage] = useState(initialLanguage);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [callMessage, setCallMessage] = useState("");
  const [calling, setCalling] = useState(false);
  const allText = language === "tr" ? "Tümü" : "All";
  const visible = useMemo(() => products.filter((p) => p.active && (selectedCategory === "all" || p.categoryId === selectedCategory) && p.translations.some((t) => t.name.toLocaleLowerCase(language === "tr" ? "tr-TR" : "en").includes(search.toLocaleLowerCase(language === "tr" ? "tr-TR" : "en")) || (t.shortDescription ?? "").toLocaleLowerCase().includes(search.toLocaleLowerCase()))), [products, selectedCategory, search, language]);
  const translate = (items: { locale: string; name: string }[]) => items.find((item) => item.locale === language)?.name ?? items.find((item) => item.locale === "tr")?.name ?? items[0]?.name ?? "";
  const text = (product: Product) => product.translations.find((item) => item.locale === language) ?? product.translations.find((item) => item.locale === "tr") ?? product.translations[0];
  async function callStaff() {
    if (!tableToken || calling) return;
    setCalling(true); setCallMessage("");
    try {
      const response = await fetch("/api/staff-calls", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tableToken }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Request failed");
      setCallMessage(language === "tr" ? "Garson çağrınız iletildi." : "Your server has been notified.");
    } catch { setCallMessage(language === "tr" ? "Çağrı gönderilemedi. Lütfen personelden yardım isteyin." : "Could not send request. Please ask a staff member."); }
    finally { setCalling(false); }
  }
  const share = async () => { try { await navigator.share({ title: businessName, url: window.location.href }); } catch { await navigator.clipboard.writeText(window.location.href); setCallMessage(language === "tr" ? "Menü bağlantısı kopyalandı." : "Menu link copied."); } };

  return <main className="menu-shell">
    <header className="topbar"><a className="wordmark" href="#top" aria-label={businessName}>{businessName}<span>BURHANİYE · ÖREN</span></a><div className="top-actions"><a className="admin-entry" href="/admin/login">Admin</a><button className="text-button" onClick={() => setLanguage(language === "tr" ? "en" : "tr")} aria-label="Change language">{language === "tr" ? "EN" : "TR"}</button><button className="icon-button" onClick={share} aria-label={language === "tr" ? "Menüyü paylaş" : "Share menu"}>↗</button></div></header>
    <section className="hero" id="top"><div className="hero-glow"/><p className="eyebrow">EST. 2018 <i/> CRAFTED AFTER DARK</p><h1>{businessName}<br/><em>After hours, made exceptional.</em></h1><p className="hero-copy">{description || (language === "tr" ? "İyi içkiler, güzel anlar." : "Good drinks, better company.")}</p><a className="gold-link" href="#menu">{language === "tr" ? "MENÜYÜ KEŞFET" : "EXPLORE THE MENU"}<span>↓</span></a></section>
    {connectionError && <div className="notice" role="alert">{language === "tr" ? "Menü verilerine şu anda ulaşılamıyor. Lütfen daha sonra tekrar deneyin." : "Menu data is currently unavailable. Please try again later."}</div>}
    {closed && <div className="notice" role="status">{language === "tr" ? "Menümüz şu anda geçici olarak kapalıdır." : "Our menu is temporarily unavailable."}</div>}
    <section className="menu-section" id="menu"><div className="section-heading"><div><p className="eyebrow">A CURATED SELECTION</p><h2>{language === "tr" ? "Menü" : "The menu"}</h2></div><span className="item-count">{visible.length} {language === "tr" ? "ÜRÜN" : "ITEMS"}</span></div>
      <label className="search-box"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={language === "tr" ? "İçki veya içerik ara" : "Search drinks or ingredients"}/><kbd>⌘ K</kbd></label>
      <nav className="category-strip" aria-label={language === "tr" ? "Menü kategorileri" : "Menu categories"}><button className={selectedCategory === "all" ? "category-chip active" : "category-chip"} onClick={() => setSelectedCategory("all")}>{allText}</button>{categories.map((category) => <button key={category.id} className={selectedCategory === category.id ? "category-chip active" : "category-chip"} onClick={() => setSelectedCategory(category.id)}>{translate(category.translations)}</button>)}</nav>
      {products.some((product) => product.featured && product.active) && selectedCategory === "all" && !search && <><div className="subheading"><span>{language === "tr" ? "BARMENİN SEÇİMİ" : "BARTENDER'S PICK"}</span><b/></div><div className="product-grid featured-grid">{products.filter((p) => p.featured && p.active).slice(0, 2).map((product) => <ProductCard key={product.id} product={product} locale={language} featured onClick={() => setSelected(product)}/>)}</div></>}
      <div className="product-grid">{visible.filter((p) => !(p.featured && selectedCategory === "all" && !search)).map((product) => <ProductCard key={product.id} product={product} locale={language} onClick={() => setSelected(product)}/>)}</div>
      {!visible.length && <div className="empty-state"><span>✳</span><h3>{language === "tr" ? "Burada henüz bir şey yok" : "Nothing here yet"}</h3><p>{language === "tr" ? "Başka bir kategori seçmeyi deneyin." : "Try another category."}</p></div>}
    </section>
    <footer className="footer"><span>{businessName} <i>·</i> {language === "tr" ? "Sorumlu tüketin." : "Please drink responsibly."}</span></footer>
    {tableToken && <div className="staff-bar"><button onClick={callStaff} disabled={calling}>{calling ? "…" : "♧"} {language === "tr" ? "Garson çağır" : "Call your server"}</button>{callMessage && <span role="status">{callMessage}</span>}</div>}
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="product-modal" role="dialog" aria-modal="true" aria-label={text(selected)?.name} onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">×</button><div className="modal-art" style={selected.imageUrl ? { backgroundImage: `linear-gradient(180deg,transparent,#111),url("${selected.imageUrl}")` } : undefined}/><div className="modal-content"><p className="eyebrow">{translate(categories.find((c) => c.id === selected.categoryId)?.translations ?? [])}</p><h2>{text(selected)?.name}</h2><p>{text(selected)?.description ?? text(selected)?.shortDescription}</p><div className="ingredient-list">{selected.ingredients.map(({ ingredient }) => <span key={ingredient.name}>{ingredient.name}</span>)}</div><div className="allergen-box"><b>{language === "tr" ? "ALERJEN BİLGİSİ" : "ALLERGEN INFORMATION"}</b><p>{selected.allergens.length ? selected.allergens.map(({ allergen }) => allergenNames[allergen.code]?.[language] ?? allergen.code).join(" · ") : language === "tr" ? "Alerjen bilgisi doğrulanmadı." : "Allergen information has not been verified."}</p><small>{selected.crossContact || (language === "tr" ? "Alerjen ve çapraz bulaşma bilgilerini sipariş öncesi ekibimizle doğrulayın." : "Please confirm allergens and cross-contact with our team before ordering.")}</small></div><strong className="modal-price">{formatPrice(selected.salePrice ?? selected.price, selected.currency, language)}{selected.abv && <small> · {selected.abv}% ABV</small>}</strong></div></section></div>}
  </main>;
}

function ProductCard({ product, locale, featured = false, onClick }: { product: Product; locale: "tr" | "en"; featured?: boolean; onClick: () => void }) {
  const translation = product.translations.find((item) => item.locale === locale) ?? product.translations.find((item) => item.locale === "tr") ?? product.translations[0];
  return <button className={`product-card${featured ? " product-card-featured" : ""}`} onClick={onClick} aria-label={`${translation?.name}, ${formatPrice(product.salePrice ?? product.price, product.currency, locale)}`}><div className="product-image" style={product.imageUrl ? { backgroundImage: `linear-gradient(180deg,transparent,rgba(0,0,0,.2)),url("${product.imageUrl}")` } : undefined}>{!product.imageUrl && <span className="glass-mark">✳</span>}{product.isNew && <span className="badge new-badge">{locale === "tr" ? "YENİ" : "NEW"}</span>}{!product.available && <span className="badge unavailable-badge">{locale === "tr" ? "SERVİS DIŞI" : "UNAVAILABLE"}</span>}</div><div className="product-info"><div><h3>{translation?.name}</h3><p>{translation?.shortDescription}</p></div><strong>{product.salePrice ? <><del>{formatPrice(product.price, product.currency, locale)}</del>{formatPrice(product.salePrice, product.currency, locale)}</> : formatPrice(product.price, product.currency, locale)}</strong></div><div className="card-tags">{product.vegan && <span>{locale === "tr" ? "Vegan" : "Vegan"}</span>}{product.vegetarian && <span>{locale === "tr" ? "Vejetaryen" : "Vegetarian"}</span>}{product.nonAlcoholic && <span>{locale === "tr" ? "Alkolsüz" : "Zero proof"}</span>}{product.volumeMl && <span>{product.volumeMl} ml</span>}</div></button>;
}
