import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://akrapro.ru/",
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: "https://akrapro.ru/shop/",
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];
}
