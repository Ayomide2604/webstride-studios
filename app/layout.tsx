import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";

const SITE_URL = "https://www.webstridestudios.ca";
const TITLE = "Web Design for Local Businesses | Webstride Studios";
const DESCRIPTION =
  "Webstride Studios builds modern, mobile-friendly websites for local businesses across Canada — trades, salons, clinics and cafés. Based in Edmonton, serving businesses Canada-wide. Free homepage mockup, hosting included on monthly plans from $49/month, or a $499 flat fee.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | Webstride Studios" },
  description: DESCRIPTION,
  keywords: [
    "web design Canada",
    "website designer Canada",
    "small business website Canada",
    "web design for trades Canada",
    "salon website Canada",
    "clinic website Canada",
  ],
  authors: [{ name: "Webstride Studios" }],
  creator: "Webstride Studios",
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "Webstride Studios",
    type: "website",
    locale: "en_CA",
    images: [{ url: "/assets/img/photos/hero-mockup.webp", width: 1400, height: 666, alt: "Modern local business website shown on desktop and mobile" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/assets/img/photos/hero-mockup.webp"],
  },
  icons: { icon: "/assets/img/logo.svg" },
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Webstride Studios",
  description: DESCRIPTION,
  url: SITE_URL,
  email: "info@webstridestudios.ca",
  telephone: "+1-437-685-5676",
  priceRange: "$49-$499",
  address: { "@type": "PostalAddress", addressLocality: "Edmonton", addressRegion: "AB", addressCountry: "CA" },
  areaServed: [{ "@type": "Country", name: "Canada" }, { "@type": "AdministrativeArea", name: "Alberta" }],
  sameAs: [
    "https://maps.app.goo.gl/bBdgqKSvzo7yDG4z5?g_st=ic",
    "https://www.instagram.com/webstridestudiosca",
    "https://www.facebook.com/people/WebStride-Studios/61576289017101/",
  ],
  makesOffer: [
    { "@type": "Offer", name: "Starter website plan", price: "49", priceCurrency: "CAD" },
    { "@type": "Offer", name: "Growth website plan", price: "99", priceCurrency: "CAD" },
    { "@type": "Offer", name: "Pro website plan", price: "149", priceCurrency: "CAD" },
    { "@type": "Offer", name: "Flat-fee starter website", price: "499", priceCurrency: "CAD" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.setAttribute('data-bs-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-bs-theme','light');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" data-bs-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }} />
        <link rel="stylesheet" href="/assets/vendor/boxicons/css/boxicons.min.css" />
        <link rel="stylesheet" href="/assets/css/theme.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
