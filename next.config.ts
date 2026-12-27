import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets `npm run dev` serve its scripts through an ngrok tunnel, for testing on a phone.
  // Dev server only: production builds don't use this list.
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
