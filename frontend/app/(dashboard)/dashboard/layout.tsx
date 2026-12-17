import { privateMetadata } from "@/lib/seo";

export const generateMetadata = () => privateMetadata("dashboard");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
