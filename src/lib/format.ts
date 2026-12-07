export function formatPrice(value: string | number, currency = "TRY", locale = "tr-TR") {
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : "tr-TR", { style: "currency", currency }).format(Number(value));
}

export function localized<T extends { locale: string }>(items: T[], locale: string): T | undefined {
  return items.find((item) => item.locale === locale) ?? items.find((item) => item.locale === "tr") ?? items[0];
}
