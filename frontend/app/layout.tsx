import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Sora } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { ApolloWrapper } from "@/components/providers/apollo-wrapper";
import { Footer } from "@/components/footer";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { I18nProvider } from "@/lib/i18n/provider";
import { resolveLocale } from "@/lib/i18n/server";
import { PAGES, SITE_NAME, SITE_URL } from "@/lib/seo";
import { structuredData } from "@/lib/structured-data";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-sora", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const GTM_ID = "GTM-TSL29NB2";

export const viewport: Viewport = { themeColor: "#05070d", colorScheme: "dark" };

// Valores por defecto de todo el sitio. Cada página pública fija su título, descripción y canónica
// en su layout.tsx (lib/seo.ts); las privadas (panel) además llevan noindex desde next.config.js.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const home = PAGES.home[locale];
  return {
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    title: { default: home.title, template: `%s | ${SITE_NAME}` },
    description: home.description,
    creator: "Fourge",
    publisher: SITE_NAME,
    category: "finance",
    formatDetection: { telephone: false, email: false, address: false },
    icons: {
      icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }, { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }],
      apple: "/brand/apple-touch-icon.png",
    },
    openGraph: { siteName: SITE_NAME, type: "website", locale: locale === "es" ? "es_CO" : "en_US" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await resolveLocale();
  return (
    <html lang={locale} className={`dark ${inter.variable} ${jetbrains.variable} ${sora.variable}`}>
      <body className="bg-dashboard font-sans text-white antialiased flex flex-col min-h-screen">
        <script
          type="application/ld+json"
          // JSON-LD estático generado en el servidor (sin datos del usuario)
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(locale)).replace(/</g, "\\u003c") }}
        />
        <I18nProvider initialLocale={locale}>
          <div className="flex-1">
            <AuthProvider>
              <ApolloWrapper>{children}</ApolloWrapper>
            </AuthProvider>
          </div>
          <Footer />
        </I18nProvider>
        <Toaster position="bottom-right" richColors theme="dark" closeButton />
        <SpeedInsights />
        {/* Google Tag Manager: carga después de que la página es interactiva para no frenar la carga.
            Solo en el dominio real: las pruebas en localhost contaban como visitas en Analytics. */}
        <Script id="gtm" strategy="afterInteractive">
          {`if(location.hostname==='${new URL(SITE_URL).hostname}'){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());
dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';document.head.appendChild(s);}`}
        </Script>
      </body>
    </html>
  );
}
