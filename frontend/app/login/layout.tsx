import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () => pageMetadata("login");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
