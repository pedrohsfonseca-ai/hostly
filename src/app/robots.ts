import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://yieldgestao.com.br";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // o produto é área logada: não faz sentido indexar nem gastar
      // orçamento de rastreio nessas rotas
      disallow: ["/admin", "/proprietario", "/login", "/relatorio", "/api"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
