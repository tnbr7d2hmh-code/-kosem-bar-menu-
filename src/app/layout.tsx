import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Köşem Bar | Cocktail Bar", template: "%s | Köşem Bar" },
  description: "Köşem Bar'ın imza kokteyllerini ve seçkin içki menüsünü keşfedin.",
  applicationName: "Köşem Bar QR Menu",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr"><body>{children}</body></html>;
}
