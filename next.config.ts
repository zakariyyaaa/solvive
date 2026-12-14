import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The sidebar's collapse toggle lives bottom-left, where the dev badge sits by default.
  devIndicators: { position: "bottom-right" },
  // Lets a phone on the same Wi-Fi load the dev build by the Mac's LAN address.
  allowedDevOrigins: ["192.168.*.*"],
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
