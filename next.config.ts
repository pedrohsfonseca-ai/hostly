import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "a0.muscache.com" },   // Airbnb CDN
      { protocol: "https", hostname: "cf.bstatic.com" },    // Booking.com CDN
      { protocol: "https", hostname: "images.unsplash.com" }, // mock images
    ],
  },
};

export default nextConfig;
