import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets `npm run dev` serve its scripts through an ngrok tunnel, for testing on a phone.
  // Dev server only: production builds don't use this list.
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app"],
  cacheComponents: true,
  experimental: {
    // Going back to a signed-in page seen in the last 30 s reuses it instead of rendering it
    // again. Saving, editing or deleting refreshes the pages, so your own changes always show.
    staleTimes: { dynamic: 30 },
  },
  partialPrefetching: true,
  // Sign-ups are closed (only allowed emails get an account), so the old page goes to sign-in.
  async redirects() {
    return [{ source: "/sign-up", destination: "/sign-in", permanent: false }];
  },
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
