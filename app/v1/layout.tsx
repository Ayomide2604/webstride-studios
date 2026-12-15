import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Webstride Studios",
  robots: { index: false, follow: false, nocache: true },
};
export default function V1Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
