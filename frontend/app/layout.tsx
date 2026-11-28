import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Sora } from "next/font/google";
import { Toaster } from "sonner";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { ApolloWrapper } from "@/components/providers/apollo-wrapper";
import { Footer } from "@/components/footer";
import { AuthProvider } from "@/lib/auth/AuthContext";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-sora", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Capital Fourge | Where Financial Knowledge Takes Shape",
  description: "Aprende conceptos financieros, prueba estrategias en un entorno sin riesgo y construye confianza antes de invertir dinero real.",
  icons: {
    icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }, { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: "/brand/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`dark ${inter.variable} ${jetbrains.variable} ${sora.variable}`}>
      <body className="bg-dashboard font-sans text-white antialiased flex flex-col min-h-screen">
        <div className="flex-1">
          <AuthProvider>
            <ApolloWrapper>{children}</ApolloWrapper>
          </AuthProvider>
        </div>
        <Footer />
        <Toaster position="bottom-right" richColors theme="dark" closeButton />
        <SpeedInsights />
      </body>
    </html>
  );
}