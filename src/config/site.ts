/** Rebrand here: all public business information belongs in config, not UI. */
export const siteConfig = {
  name: "Zoorca",
  fullName: "Zoorca Fashion & Footwear",
  description: "Discover and sell new and pre-owned fashion and footwear.",
  locale: "en-BD",
  currency: "BDT",
  timeZone: "Asia/Dhaka",
  brand: {
    mark: "/images/zoorca/brand-mark.webp",
    wordmark: "/images/zoorca/brand-wordmark.webp",
  },
  support: {
    phone: "+8801638284464",
    whatsapp: "8801638284464",
    email: "info@zoorcafashion.com",
    alternateEmail: "zoorcafashion@gmail.com",
    address: "Shop #117 & 118, Rupayan Delwar Tower, Police Line Road, Kandir Par, Cumilla-3500",
    website: "https://www.zoorcafashion.com",
  },
  // Public handles supplied on the business card; confirm profile URLs before launch.
  socials: [
    { name: "Facebook", href: "https://www.facebook.com/zoorcafashion" },
    { name: "Instagram", href: "https://www.instagram.com/zoorcafashion/" },
    { name: "YouTube", href: "https://www.youtube.com/@ZoorcaFashion" },
    { name: "LinkedIn", href: "https://www.linkedin.com/company/zoorca-fashion/" },
  ],
  apiOrigin: (process.env.NEXT_PUBLIC_API_URL || "https://zoorca-server.vercel.app").replace(/\/+$/, ""),
} as const;

export const supportLinks = {
  call: `tel:${siteConfig.support.phone}`,
  whatsapp: `https://wa.me/${siteConfig.support.whatsapp}`,
  email: `mailto:${siteConfig.support.email}`,
} as const;
