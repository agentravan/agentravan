/**
 * Brand configuration. Change these values to white-label the product.
 * Every screen reads the product name from here.
 */
export const BRAND = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "VidyaFlow",
  tagline: "Fee Autopilot, Safety & Admin for Indian schools",
  supportWhatsApp: "+91 73890 41122",
  supportEmail: "care@vidyaflow.in",
  hostingRegion: "AWS ap-south-1 (Mumbai)",
} as const;
