"use client";

import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";

type Translation = { locale: string; name: string; shortDescription: string | null; description: string | null };
type Category = { id: string; slug?: string; imageUrl?: string | null; translations: { locale: string; name: string }[] };
type Product = { id: string; price: string; salePrice: string | null; currency: string; imageUrl: string | null; active: boolean; available: boolean; featured: boolean; isNew: boolean; abv: string | null; volumeMl: number | null; calories: number | null; crossContact: string | null; vegan: boolean; vegetarian: boolean; nonAlcoholic: boolean; categoryId: string; translations: Translation[]; ingredients: { ingredient: { name: string } }[]; allergens: { allergen: { code: string } }[] };
type Props = { adminPath: string | null; businessName: string; description: string; logoUrl?: string; contacts: { phone?: string; email?: string; website?: string; instagram?: string; facebook?: string; tiktok?: string }; categories: Category[]; products: Product[]; language: "tr" | "en"; tableToken: string | null; closed: boolean; connectionError?: boolean };
const allergenNames: Record<string, { tr: string; en: string }> = { GLUTEN: { tr: "Gluten içeren tahıllar", en: "Gluten cereals" }, DAIRY: { tr: "Süt ürünleri", en: "Dairy" }, EGGS: { tr: "Yumurta", en: "Eggs" }, PEANUTS: { tr: "Yer fıstığı", en: "Peanuts" }, TREE_NUTS: { tr: "Sert kabuklu yemişler", en: "Tree nuts" }, SOY: { tr: "Soya", en: "Soy" }, FISH: { tr: "Balık", en: "Fish" }, CRUSTACEANS: { tr: "Kabuklu deniz ürünleri", en: "Crustaceans" }, CELERY: { tr: "Kereviz", en: "Celery" }, MUSTARD: { tr: "Hardal", en: "Mustard" }, SESAME: { tr: "Susam", en: "Sesame" }, SULPHITES: { tr: "Sülfitler", en: "Sulphites" }, LUPIN: { tr: "Acı bakla", en: "Lupin" }, MOLLUSCS: { tr: "Yumuşakçalar", en: "Molluscs" } };

export function MenuClient({ adminPath, businessName, description, logoUrl, contacts, categories, products, language: initialLanguage, tableToken, closed, connectionError = false }: Props) {
  const [language, setLanguage] = useState(initialLanguage);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selected, setSelected] = useState<Product | null>(null);
  const [callMessage, setCallMessage] = useState("");
  const [calling, setCalling] = useState(false);
  const visible = useMemo(
    () => products.filter((product) => product.active && (selectedCategory === "all" || product.categoryId === selectedCategory)),
    [products, selectedCategory],
  );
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

  const socialLinks = [
    { label: "Instagram", href: contacts.instagram },
    { label: "Facebook", href: contacts.facebook },
    { label: "TikTok", href: contacts.tiktok },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));
  const categoryImages: Record<string, string> = {
    cocktails: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=85",
    signature: "https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=900&q=85",
    beer: "https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=900&q=85",
    wine: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=900&q=85",
    whisky: "https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=900&q=85",
    vodka: "https://images.unsplash.com/photo-1605027990121-9e8a9c5b8a3e?auto=format&fit=crop&w=900&q=85",
    gin: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=900&q=85",
    rum: "https://images.unsplash.com/photo-1560512823-829485b8bf24?auto=format&fit=crop&w=900&q=85",
    tequila: "https://images.unsplash.com/photo-1560508179-b2c9a3f8bb5c?auto=format&fit=crop&w=900&q=85",
    liqueurs: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=85",
    champagne: "https://images.unsplash.com/photo-1597696929736-6df9d7ca5bb4?auto=format&fit=crop&w=900&q=85",
    shots: "https://images.unsplash.com/photo-1575650772417-e6b5bed2c0a6?auto=format&fit=crop&w=900&q=85",
    "soft-drinks": "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85",
    coffee: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85",
    snacks: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
    food: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
  };
  return <main className="menu-shell">
    <header className="topbar"><a className="wordmark" href="#top" aria-label={businessName}>{logoUrl && <span className="business-logo" style={{ backgroundImage: `url("${logoUrl}")` }} aria-hidden="true"/>}<span className="brand-name">{businessName}</span></a><div className="top-actions">{adminPath && <a className="admin-entry" href={`${adminPath}/login`}>Admin</a>}<button className="text-button" onClick={() => setLanguage(language === "tr" ? "en" : "tr")} aria-label="Change language">{language === "tr" ? "EN" : "TR"}</button><button className="icon-button" onClick={share} aria-label={language === "tr" ? "Menüyü paylaş" : "Share menu"}>↗</button></div></header>
    <section className="hero" id="top"><video className="hero-video" autoPlay loop muted playsInline preload="metadata" poster="https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1800&q=85" aria-hidden="true"><source src="/videos/bar-ambience.mp4" type="video/mp4"/></video><h1>{businessName}</h1>{description && <p className="hero-copy">{description}</p>}<a className="gold-link" href="#menu">{language === "tr" ? "MENÜYÜ GÖR" : "VIEW MENU"}<span>↓</span></a></section>
    {connectionError && <div className="notice" role="alert">{language === "tr" ? "Demo menü: Veritabanı bağlantısı yok. Ürünler ve fiyatlar örnektir; gerçek menü için veritabanını bağlayın." : "Demo menu: The database is unavailable. Products and prices are examples; connect the database for the live menu."}</div>}
    {closed && <div className="notice" role="status">{language === "tr" ? "Menümüz şu anda geçici olarak kapalıdır." : "Our menu is temporarily unavailable."}</div>}
    <section className="menu-section" id="menu"><div className="section-heading"><div><h2>{language === "tr" ? "Menü" : "Menu"}</h2></div><span className="item-count">{visible.length} {language === "tr" ? "ÜRÜN" : "ITEMS"}</span></div>
      {selectedCategory === "all" && <div className="category-grid" aria-label={language === "tr" ? "Menü kategorileri" : "Menu categories"}>{categories.filter((category) => products.some((product) => product.categoryId === category.id && product.active)).map((category) => {
        const translation = category.translations.find((item) => item.locale === language) ?? category.translations.find((item) => item.locale === "tr") ?? category.translations[0];
        const image = category.imageUrl || categoryImages[category.slug ?? ""] || "https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=85";
        return <button key={category.id} className="category-card" onClick={() => { setSelectedCategory(category.id); document.getElementById("product-list")?.scrollIntoView({ behavior: "smooth" }); }}><span className="category-card-image" style={{ backgroundImage: `linear-gradient(180deg,rgba(9,10,9,.05),rgba(9,10,9,.82)),url("${image}")` }}/><strong>{translation?.name}</strong><small>{products.filter((product) => product.categoryId === category.id && product.active).length} {language === "tr" ? "çeşit" : "options"}</small></button>;
      })}</div>}
      {selectedCategory !== "all" && <div className="category-filter-heading"><button type="button" onClick={() => setSelectedCategory("all")}>← {language === "tr" ? "Tüm kategoriler" : "All categories"}</button><strong>{translate(categories.find((category) => category.id === selectedCategory)?.translations ?? [])}</strong></div>}
      {selectedCategory === "all" && products.some((product) => product.featured && product.active) && <><div className="subheading"><span>{language === "tr" ? "ÖNE ÇIKANLAR" : "FEATURED"}</span><b/></div><div className="product-grid featured-grid" id="product-list">{products.filter((p) => p.featured && p.active).slice(0, 2).map((product) => <ProductCard key={product.id} product={product} locale={language} featured onClick={() => setSelected(product)}/>)}</div></>}
      {selectedCategory !== "all" && <div id="product-list"/>}
      <div className="product-grid">{visible.filter((p) => selectedCategory !== "all" || !p.featured).map((product) => <ProductCard key={product.id} product={product} locale={language} onClick={() => setSelected(product)}/>)}</div>
      {!visible.length && <div className="empty-state"><h3>{language === "tr" ? "Bu kategoride ürün yok" : "No products in this category"}</h3></div>}
    </section>
    <footer className="footer"><span>{businessName}</span><div className="footer-links">{contacts.phone && <a href={`tel:${contacts.phone}`}>{contacts.phone}</a>}{contacts.email && <a href={`mailto:${contacts.email}`}>{contacts.email}</a>}{contacts.website && <a href={contacts.website} target="_blank" rel="noreferrer">Web</a>}{socialLinks.map((item) => <a key={item.label} href={item.href} target="_blank" rel="noreferrer">{item.label}</a>)}</div></footer>
    {tableToken && <div className="staff-bar"><button onClick={callStaff} disabled={calling}>{calling ? "…" : "♧"} {language === "tr" ? "Garson çağır" : "Call your server"}</button>{callMessage && <span role="status">{callMessage}</span>}</div>}
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="product-modal" role="dialog" aria-modal="true" aria-label={text(selected)?.name} onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">×</button><div className="modal-art" style={selected.imageUrl ? { backgroundImage: `linear-gradient(180deg,transparent,#111),url("${selected.imageUrl}")` } : undefined}/><div className="modal-content"><p className="eyebrow">{translate(categories.find((c) => c.id === selected.categoryId)?.translations ?? [])}</p><h2>{text(selected)?.name}</h2><p>{text(selected)?.description ?? text(selected)?.shortDescription}</p><div className="ingredient-list">{selected.ingredients.map(({ ingredient }) => <span key={ingredient.name}>{ingredient.name}</span>)}</div><div className="allergen-box"><b>{language === "tr" ? "ALERJEN BİLGİSİ" : "ALLERGEN INFORMATION"}</b><p>{selected.allergens.length ? selected.allergens.map(({ allergen }) => allergenNames[allergen.code]?.[language] ?? allergen.code).join(" · ") : language === "tr" ? "Alerjen bilgisi doğrulanmadı." : "Allergen information has not been verified."}</p><small>{selected.crossContact || (language === "tr" ? "Alerjen ve çapraz bulaşma bilgilerini sipariş öncesi ekibimizle doğrulayın." : "Please confirm allergens and cross-contact with our team before ordering.")}</small></div><strong className="modal-price">{formatPrice(selected.salePrice ?? selected.price, selected.currency, language)}{selected.abv && <small> · {selected.abv}% ABV</small>}</strong></div></section></div>}
  </main>;
}

function ProductCard({ product, locale, featured = false, onClick }: { product: Product; locale: "tr" | "en"; featured?: boolean; onClick: () => void }) {
  const translation = product.translations.find((item) => item.locale === locale) ?? product.translations.find((item) => item.locale === "tr") ?? product.translations[0];
  return <button className={`product-card${featured ? " product-card-featured" : ""}`} onClick={onClick} aria-label={`${translation?.name}, ${formatPrice(product.salePrice ?? product.price, product.currency, locale)}`}><div className="product-image" style={product.imageUrl ? { backgroundImage: `linear-gradient(180deg,transparent,rgba(0,0,0,.2)),url("${product.imageUrl}")` } : undefined}>{!product.imageUrl && <span className="glass-mark">✳</span>}{product.isNew && <span className="badge new-badge">{locale === "tr" ? "YENİ" : "NEW"}</span>}{!product.available && <span className="badge unavailable-badge">{locale === "tr" ? "SERVİS DIŞI" : "UNAVAILABLE"}</span>}</div><div className="product-info"><div><h3>{translation?.name}</h3><p>{translation?.shortDescription}</p></div><strong>{product.salePrice ? <><del>{formatPrice(product.price, product.currency, locale)}</del>{formatPrice(product.salePrice, product.currency, locale)}</> : formatPrice(product.price, product.currency, locale)}</strong></div><div className="card-tags">{product.vegan && <span>{locale === "tr" ? "Vegan" : "Vegan"}</span>}{product.vegetarian && <span>{locale === "tr" ? "Vejetaryen" : "Vegetarian"}</span>}{product.nonAlcoholic && <span>{locale === "tr" ? "Alkolsüz" : "Zero proof"}</span>}{product.volumeMl && <span>{product.volumeMl} ml</span>}</div></button>;
}
