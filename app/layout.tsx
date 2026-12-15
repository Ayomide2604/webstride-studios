import type { Metadata } from "next";
// Bootstrap 5 (npm dependency). Silicon's theme.min.css (linked in <head>
// below) is built on Bootstrap and loads after it, so Silicon components
// and variables win where they overlap.
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Webstride Studios — Websites for Edmonton Local Businesses",
  description:
    "Webstride Studios builds modern, mobile-friendly websites for Edmonton trades, salons, clinics and local businesses. Plans from $49/month or a $499 flat fee.",
  authors: [{ name: "Michael Olowu" }],
  creator: "Michael Olowu, Webstride Studios",
  openGraph: {
    title: "Webstride Studios — Websites for Edmonton Local Businesses",
    description:
      "Modern, mobile-friendly websites for Edmonton trades, salons, clinics and local businesses. Plans from $49/month or a $499 flat fee.",
    siteName: "Webstride Studios",
    type: "website",
    locale: "en_CA",
  },
  icons: { icon: "/assets/img/logo.svg" },
};

// Silicon theme switcher behaviour, before first paint: saved choice wins,
// otherwise light (matching the Silicon template default).
const themeScript = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.setAttribute('data-bs-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-bs-theme','light');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-bs-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="stylesheet" href="/assets/vendor/boxicons/css/boxicons.min.css" />
        <link rel="stylesheet" href="/assets/css/theme.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
