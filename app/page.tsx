import { preload } from "react-dom";
import { Contacts } from "@/components/contacts";
import { Hero } from "@/components/hero";
import { MediaSection } from "@/components/media-section";
import { Portfolio } from "@/components/portfolio";
import { School } from "@/components/school";
import { Services } from "@/components/services";
import { ShopTeaser } from "@/components/shop-teaser";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MobileCta } from "@/components/mobile-cta";
import { hero } from "@/lib/content";

export default function HomePage() {
  const heroImage = hero.image;
  const heroPreload = heroImage.webpSrcSet
    ? heroImage.webpSrcSet.split(",")[0]?.trim().split(/\s+/)[0]
    : heroImage.src;

  preload(heroPreload || heroImage.src, {
    as: "image",
    imageSrcSet: heroImage.webpSrcSet || heroImage.srcSet,
    imageSizes: "100vw",
    fetchPriority: "high",
  });

  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Services />
        <Portfolio />
        <ShopTeaser />
        <MediaSection />
        <School />
        <Contacts />
      </main>
      <SiteFooter />
      <MobileCta />
    </>
  );
}
