import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    // instance settings, inlined so client components format dates in the city's time zone
    SITE_NAME: process.env.SITE_NAME ?? "DC Tech Events",
    SITE_CITY: process.env.SITE_CITY ?? "Washington, DC",
    SITE_TIMEZONE: process.env.SITE_TIMEZONE ?? "America/New_York",
    SITE_URL: process.env.SITE_URL ?? "https://dc.localtech.events",
    DEMO_MODE: process.env.DEMO_MODE ?? "true",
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
