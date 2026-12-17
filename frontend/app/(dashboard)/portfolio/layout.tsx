import { privateMetadata } from "@/lib/seo";

export const generateMetadata = () => privateMetadata("portfolios");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
