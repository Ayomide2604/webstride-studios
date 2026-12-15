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
  // PNG logo (cropped from Ayomide's uploaded PNG, transparent) on live domain.
  // SVG is blocked by Gmail/Outlook, so emails must use PNG.
  // Shown on a white rounded card in the purple header.
  // All-white version for dark backgrounds: /logo-email-light.png
  logoUrl: "https://www.webstridestudios.ca/logo-email.png",
  siteUrl: "https://www.webstridestudios.ca",
  blogUrl: "https://www.webstridestudios.ca/blog",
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
