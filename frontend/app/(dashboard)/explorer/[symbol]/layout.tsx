import { assetMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }) {
  return assetMetadata(decodeURIComponent((await params).symbol));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
