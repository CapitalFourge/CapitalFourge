import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

// Cloudflare antepone su robots.txt gestionado (señales de contenido y bloqueo de rastreadores de IA).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
