import { shop } from "@/lib/content";
import { formatPrice } from "@/lib/shop";
import { ArrowRight } from "./icons";
import { MediaImage } from "./media-image";
import { SectionHeading } from "./section-heading";

export function ShopTeaser() {
  const products = shop.products.slice(0, 4);

  if (!products.length) return null;

  return (
    <section id="shop" className="section bg-base">
      <div className="shell">
        <SectionHeading
          eyebrow={shop.eyebrow}
          lines={shop.title}
          lead={shop.lead}
          action={
            <a href="/shop/" className="btn btn-outline btn-sm">
              Все товары
              <ArrowRight className="h-4 w-4" />
            </a>
          }
        />

        <div className="mt-9 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-4">
          {products.map((product) => (
            <a
              key={product.id}
              href={`/shop/?product=${encodeURIComponent(product.id)}`}
              className="group flex flex-col overflow-hidden rounded-[20px] border border-white/10 bg-[#141416] transition-colors duration-300 hover:border-white/25 sm:rounded-[22px]"
            >
              <span className="relative block aspect-square overflow-hidden bg-white/[0.03]">
                <MediaImage
                  image={{
                    src: product.image,
                    srcSet: product.imageSrcSet,
                    webpSrcSet: product.imageWebpSrcSet,
                    width: product.imageWidth,
                    height: product.imageHeight,
                    alt: product.imageAlt,
                  }}
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                />
                {product.badge && (
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-accent px-2 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#17130f]">
                    {product.badge}
                  </span>
                )}
              </span>

              <span className="flex flex-1 flex-col p-3.5 sm:p-4">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
                  {product.category}
                </span>
                <span className="mt-1.5 font-display text-[14.5px] font-medium leading-[1.25] tracking-[-0.02em] text-ink transition-colors duration-300 group-hover:text-accent sm:text-[16px]">
                  {product.title}
                </span>
                <span className="mt-auto flex items-baseline gap-2 pt-3">
                  <span className="text-[14px] font-semibold text-ink sm:text-[15px]">
                    {formatPrice(product.price)}
                  </span>
                  {product.oldPrice > product.price && (
                    <span className="text-[11.5px] text-ink/35 line-through">
                      {formatPrice(product.oldPrice)}
                    </span>
                  )}
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
