import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Webstride Studios — Websites for Edmonton Local Businesses",
  description:
    "Webstride Studios builds modern, mobile-friendly websites for Edmonton trades, salons, clinics and local businesses. Plans from $49/month or a $499 flat fee.",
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
