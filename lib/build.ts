/**
 * A new value is generated for every `next dev` / `next build` in
 * next.config.mjs. It is embedded into the HTML (`data-build`) and the client
 * bundle. If a CDN/tunnel serves old HTML with a newer JS bundle, BuildGuard
 * performs one cache-busting reload instead of hydrating mismatched markup.
 */
export const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID || "dev";
