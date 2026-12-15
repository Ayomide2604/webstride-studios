// Shared Webstride email design tokens — modern, email-client safe.
export const brand = {
  purple: "#7570f5",
  purpleDark: "#5a55d6",
  lavender: "#eceaff",
  lavenderSoft: "#f5f4ff",
  ink: "#17142e",
  body: "#3d3a52",
  muted: "#7a7794",
  border: "#e6e4f5",
  bg: "#f4f3fb",
  white: "#ffffff",
  green: "#16a34a",
  greenBg: "#e8f7ee",
  // Logo hosted on the live site. Domain move to webstridestudios.ca is
  // in progress — update this one constant once DNS is live.
  logoUrl: "https://webstride-studios-mz9k.vercel.app/logo.svg",
  siteUrl: "https://webstride-studios-mz9k.vercel.app",
  blogUrl: "https://webstride-studios-mz9k.vercel.app/blog",
  contactEmail: "info@webstridestudios.ca",
  phone: "437-685-5676",
  font: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
};

export interface LeadData {
  name: string;
  business: string;
  email: string;
  phone?: string;
  type?: string;
  plan?: string;
  extras?: string[];
  estimateLine?: string;
  message?: string;
}
