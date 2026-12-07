import { preload } from "react-dom";
import { Advantages } from "@/components/advantages";
import { Contacts } from "@/components/contacts";
import { Hero } from "@/components/hero";
import { MediaSection } from "@/components/media-section";
import { Portfolio } from "@/components/portfolio";
import { School } from "@/components/school";
import { Services } from "@/components/services";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MobileCta } from "@/components/mobile-cta";
import { hero } from "@/lib/content";

export default function HomePage() {
  preload(hero.image.src, {
    as: "image",
    imageSrcSet: hero.image.srcSet,
    imageSizes: "100vw",
    fetchPriority: "high",
  });

  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Services />
        <Advantages />
        <Portfolio />
        <MediaSection />
        <School />
        <Contacts />
      </main>
      <SiteFooter />
      <MobileCta />
    </>
  );
}
