import { resolveLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { simuladorStructuredData } from "@/lib/structured-data";

export const generateMetadata = () => pageMetadata("simuladorColombia");

export default async function Layout({ children }: { children: React.ReactNode }) {
  const locale = await resolveLocale();
  return (
    <>
      <script
        type="application/ld+json"
        // JSON-LD estático generado en el servidor (sin datos del usuario)
        dangerouslySetInnerHTML={{ __html: JSON.stringify(simuladorStructuredData(locale)).replace(/</g, "\\u003c") }}
      />
      {children}
    </>
  );
}
