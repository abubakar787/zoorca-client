import { z } from "zod";

/** Strong client-side UX validation. Backend remains authoritative. */
export const emailSchema = z.email().max(254);
export const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128)
  .regex(/[A-Z]/, "Include an uppercase letter.").regex(/[a-z]/, "Include a lowercase letter.");
export const nameSchema = z.string().trim().min(2, "Enter your full name.").max(80);
export const profileSchema = z.object({
  id: z.string().min(1), name: z.string(), email: z.string(),
  image: z.string().nullable(), phone: z.string().nullable(), address: z.string().nullable(),
  role: z.enum(["buyer", "seller", "admin"]),
  sellerStatus: z.enum(["pending", "approved", "rejected"]).nullable(),
  sellerSuspended: z.boolean(), isBanned: z.boolean(),
});
export type Profile = z.infer<typeof profileSchema>;
export const applicationSchema = z.object({
  id: z.string(), businessName: z.string(), description: z.string(),
  status: z.enum(["pending", "approved", "rejected"]),
  rejectionReason: z.string().nullable(), createdAt: z.string(),
});
export type Application = z.infer<typeof applicationSchema>;

export function canApply(profile: Profile): boolean {
  return !profile.isBanned && !profile.sellerSuspended &&
    (profile.role === "buyer" || (profile.role === "seller" &&
      (profile.sellerStatus === "pending" || profile.sellerStatus === "rejected")));
}

/** Allow only existing internal destinations. Do not accept open redirects. */
export function safeReturnTo(value?: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\s\u0000-\u001f]/.test(value)) return "/account";
  try {
    const url = new URL(value, "https://zoorca.invalid");
    if (url.origin !== "https://zoorca.invalid" || url.hash) return "/account";
    if (["/account", "/dashboard", "/seller/apply", "/listings", "/cart", "/wishlist", "/checkout", "/orders", "/payments", "/dashboard/seller/sales"].includes(url.pathname) ||
        /^\/(?:listings|orders)\/[a-f0-9]{24}$/i.test(url.pathname) ||
        /^\/payment\/[a-f0-9]{24}\/result$/i.test(url.pathname) ||
        /^\/dashboard\/admin(?:\/(?:users|sellers|applications|listings|categories|orders|transactions|reviews|profile|notifications|sales-recovery|product-updates))?$/.test(url.pathname) ||
        /^\/dashboard\/admin\/(?:applications|listings|orders)\/[a-f0-9]{24}$/i.test(url.pathname) ||
        /^\/dashboard\/admin\/(?:users|sellers)\/[a-zA-Z0-9_-]{1,128}$/.test(url.pathname) ||
        /^\/dashboard\/seller(?:\/(?:listings|listings\/create|sales|purchases|payments|notifications|profile))?$/.test(url.pathname) ||
        /^\/dashboard\/seller\/(?:sales|purchases)\/[a-f0-9]{24}$/i.test(url.pathname) ||
        /^\/dashboard\/seller\/listings\/[a-f0-9]{24}\/edit$/i.test(url.pathname) ||
        /^\/dashboard\/user(?:\/(?:orders|wishlist|payments|reviews|notifications|profile|become-seller))?$/.test(url.pathname) ||
        /^\/dashboard\/user\/orders\/[a-f0-9]{24}$/i.test(url.pathname)) return url.pathname + url.search;
  } catch { /* invalid URLs return to account */ }
  return "/account";
}

export const IMAGE_MAX_BYTES = 4 * 1024 * 1024; // compatible with hosted upload limit
export function imageError(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Choose a JPEG, PNG or WebP image.";
  if (file.size < 1 || file.size > IMAGE_MAX_BYTES) return "Choose an image up to 4 MB.";
  return null;
}
export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(part => [...part][0] ?? "").join("").toUpperCase() || "Z";
}
export function roleLabel(profile: Profile): string {
  if (profile.role === "admin") return "Administrator";
  if (profile.sellerSuspended) return "Seller access suspended";
  if (profile.sellerStatus === "pending") return "Seller approval pending";
  if (profile.role === "seller" && profile.sellerStatus === "approved") return "Approved seller";
  if (profile.sellerStatus === "rejected") return "Buyer · application rejected";
  return "Buyer";
}

/** Choose the default workspace using only a server-confirmed account role.
 * Each dashboard and its APIs still enforce their own authorization. */
export function dashboardHome(profile: Profile): "/dashboard/admin" | "/dashboard/seller" | "/dashboard/user" | "/unauthorized" {
  if (profile.isBanned) return "/unauthorized";
  if (profile.role === "admin") return "/dashboard/admin";
  // Seller workspace renders the application/status panel if not approved.
  if (profile.role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

/** Explicit valid destinations (e.g. checkout) take precedence after login. */
export function loginReturnTo(next: string | null, intent: "buy" | "sell"): string {
  if (intent === "sell") return "/seller/apply";
  return next ? safeReturnTo(next) : "/dashboard";
}
