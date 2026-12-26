import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { ArrivalTicker } from "@/components/home/arrival-ticker";
import { SiteFooter } from "@/components/layout/site-footer";
import { SupportWidget } from "@/components/support/support-widget";
import { DM_Sans, Playfair_Display, Geist_Mono } from "next/font/google";
import { AppProviders } from "@/providers/app-providers";
import { siteConfig } from "@/config/site";
import "./globals.css";
import "./storefront.css";
import "./arrival-ticker.css";
import "./hero-media.css";

// Figma: DM Sans for interface text; Playfair Display for display headings.
// Keep the existing mono font for technical or tabular content.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.fullName,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  manifest: "/manifest.webmanifest",
  appleWebApp: {capable:true,title:"Zoorca",statusBarStyle:"default"},
  icons: {apple:"/pwa/icon-192.png"},
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes adjusts the HTML class before hydration.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${dmSans.variable} ${playfair.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppProviders>
          {/* Global storefront chrome. Dashboard-specific layouts can later be split into route groups. */}
          {/* One sticky wrapper: header and ticker scroll together, on every route.
              Do not put overflow:hidden on this wrapper; it must remain sticky. */}
          <div className="zoorca-sticky-chrome">
            <Suspense fallback={<div className="min-h-24 border-b bg-card" />}><SiteHeader /></Suspense>
            <ArrivalTicker />
          </div>
          {children}
          <SiteFooter />
          <SupportWidget />
        </AppProviders>
      </body>
    </html>
  );
}
