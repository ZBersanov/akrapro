import type { Metadata, Viewport } from "next";
import { preconnect } from "react-dom";
import "./globals.css";
import { hero, site } from "@/lib/content";
import { BUILD_ID } from "@/lib/build";
import { BuildGuard } from "@/components/build-guard";
import { CartDrawer } from "@/components/cart-drawer";
import { CartProvider } from "@/components/cart-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://akrapro.ru"),
  title: {
    default: "Akrapro Detailing — детейлинг-студия в Грозном",
    template: "%s — Akrapro Detailing",
  },
  description:
    "Детейлинг-студия Akrapro в Грозном: полировка, керамические покрытия, оклейка плёнкой, бронирование и защита автомобиля. 8+ лет опыта, 5000 автомобилей, собственная школа детейлинга.",
  keywords: [
    "детейлинг Грозный",
    "полировка автомобиля Грозный",
    "керамика на авто",
    "оклейка плёнкой",
    "бронирование лобового",
    "Akrapro",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "/",
    siteName: "Akrapro Detailing",
    title: "Akrapro Detailing — детейлинг-студия в Грозном",
    description:
      "Полировка, керамика, оклейка плёнкой и защита автомобиля. Студия детейлинга Akrapro, Грозный.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Akrapro Detailing" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Akrapro Detailing — детейлинг-студия в Грозном",
    description: "Полировка, керамика, оклейка плёнкой и защита автомобиля.",
    images: ["/og.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A0A0B",
  colorScheme: "dark",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "AutoRepair",
  name: site.name,
  url: "https://akrapro.ru",
  image: "https://akrapro.ru/og.jpg",
  telephone: site.phone,
  priceRange: "₽₽",
  areaServed: site.city,
  address: {
    "@type": "PostalAddress",
    streetAddress: site.addressShort,
    addressLocality: site.city,
    addressCountry: "RU",
  },
};

/** Prevent `</script>` and line-separator breaks when embedding JSON in HTML. */
const jsonLdString = JSON.stringify(jsonLd)
  .replace(/</g, "\\u003c")
  .replace(/>/g, "\\u003e")
  .replace(/&/g, "\\u0026")
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const heroOrigin = (() => {
    try {
      const origin = new URL(hero.image.src).origin;
      return origin === "https://akrapro.ru" ? "" : origin;
    } catch {
      return "";
    }
  })();

  if (heroOrigin) {
    preconnect(heroOrigin, { crossOrigin: "anonymous" });
  }

  return (
    <html lang="ru" data-build={BUILD_ID}>
      <body className="bg-base text-ink antialiased">
        <CartProvider>
          <BuildGuard />
          {children}
          <CartDrawer />
          <noscript>
            <style>{`[style*="opacity:0"]{opacity:1!important}.clip-line>span{transform:none!important}[style*="clip-path"]{clip-path:none!important}`}</style>
          </noscript>
          <script type="application/ld+json">{jsonLdString}</script>
        </CartProvider>
      </body>
    </html>
  );
}
