import type { Metadata } from "next";
import { MobileCta } from "@/components/mobile-cta";
import { Shop } from "@/components/shop";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { shop, site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Магазин",
  description:
    "Автохимия, аксессуары и материалы Akrapro: шампуни, керамика, микрофибра, плёнки и подарочные сертификаты. Самовывоз в Грозном или доставка по городу.",
  alternates: { canonical: "/shop/" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "/shop/",
    siteName: "Akrapro Detailing",
    title: "Магазин — Akrapro Detailing",
    description:
      "Товары, которые мы используем в студии: автохимия, аксессуары, материалы и сертификаты.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Магазин Akrapro" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Магазин — Akrapro Detailing",
    description: "Автохимия, аксессуары и материалы Akrapro.",
    images: ["/og.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Магазин Akrapro Detailing",
  url: "https://akrapro.ru/shop/",
  itemListElement: shop.products.map((product, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Product",
      name: product.title,
      description: product.description,
      category: product.category,
      image: product.image.startsWith("http")
        ? product.image
        : `https://akrapro.ru${product.image}`,
      offers: {
        "@type": "Offer",
        priceCurrency: "RUB",
        price: product.price,
        availability: /заказ/i.test(product.badge)
          ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock",
        url: `https://akrapro.ru/shop/?product=${encodeURIComponent(product.id)}`,
        seller: { "@type": "Organization", name: site.name },
      },
    },
  })),
};

const jsonLdString = JSON.stringify(jsonLd)
  .replace(/</g, "\\u003c")
  .replace(/>/g, "\\u003e")
  .replace(/&/g, "\\u0026")
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029");

export default function ShopPage() {
  return (
    <>
      <SiteHeader />
      <main id="top" className="pt-[72px] lg:pt-[80px]">
        <Shop />
      </main>
      <SiteFooter />
      <MobileCta />
      <script type="application/ld+json">{jsonLdString}</script>
    </>
  );
}
