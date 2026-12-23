/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingExcludes: {
    // Route names are globs here, so [category] itself would only match one letter
    "/photography/*": ["./public/photography/**/*"],
    "/photo-phone/**": ["./public/photography/**/*"],
  },
};

export default nextConfig;
