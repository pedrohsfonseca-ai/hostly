import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "a0.muscache.com" },   // Airbnb CDN
      { protocol: "https", hostname: "cf.bstatic.com" },    // Booking.com CDN
      { protocol: "https", hostname: "images.unsplash.com" }, // mock images
    ],
  },

  // Caminhos anteriores à organização por prefixo. Links de relatório já
  // enviados a proprietários apontam para /relatorio/AAAA-MM, e o painel
  // da gestora estava em /admin — 308 para não quebrar nada guardado.
  async redirects() {
    return [
      { source: "/admin", destination: "/admin-yield", permanent: true },
      { source: "/admin/:path*", destination: "/admin-yield/:path*", permanent: true },
      { source: "/proprietario", destination: "/area-do-proprietario", permanent: true },
      { source: "/proprietario/:path*", destination: "/area-do-proprietario/:path*", permanent: true },
      { source: "/relatorio/:path*", destination: "/area-do-proprietario/relatorio/:path*", permanent: true },
      { source: "/login", destination: "/area-do-proprietario/login", permanent: true },
    ];
  },
};

export default nextConfig;
