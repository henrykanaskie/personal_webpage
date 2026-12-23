/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingExcludes: {
    "/photography/[category]": ["./public/photography/**/*"],
    "/photo-phone/[dir]/[file]": ["./public/photography/**/*"],
  },
};

export default nextConfig;
