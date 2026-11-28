import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Inter, JetBrains_Mono, Sora } from "next/font/google";
import { Toaster } from "sonner";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { ApolloWrapper } from "@/components/providers/apollo-wrapper";
import { Footer } from "@/components/footer";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { I18nProvider } from "@/lib/i18n/provider";
import { DOCUMENT_TITLE, LOCALE_COOKIE, localeFromAcceptLanguage, normalizeLocale } from "@/lib/i18n/locale";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-sora", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  return {
    title: DOCUMENT_TITLE[locale],
    description:
      locale === "es"
        ? "Practica con dinero ficticio y precios reales: arma portafolios, opera acciones, cripto, divisas y materias primas, y mide tus resultados."
        : "Practice with play money and real prices: build portfolios, trade stocks, crypto, forex and commodities, and track your results.",
    icons: {
      icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }, { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }],
      apple: "/brand/apple-touch-icon.png",
    },
  };
}

/** Idioma inicial: la cookie de elección del usuario; si no hay, el Accept-Language del navegador. */
async function resolveLocale() {
  const [cookieStore, h] = await Promise.all([cookies(), headers()]);
  return normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value) ?? localeFromAcceptLanguage(h.get("accept-language"));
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
      </body>
    </html>
  );
}
