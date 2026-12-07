/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  env: {
    // Unique per dev start / production build. Used by BuildGuard to detect
    // stale HTML served from a tunnel/CDN cache.
    NEXT_PUBLIC_BUILD_ID: process.env.BUILD_ID || String(Date.now()),
  },
};

export default nextConfig;
