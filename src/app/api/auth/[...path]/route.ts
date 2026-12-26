import { forwardAuth } from "@/lib/auth-proxy";

// Use a real uncached Route Handler, not a client-side redirect. This preserves
// HttpOnly session cookies and the OAuth callback on the storefront origin.
type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context) {
  const { path } = await context.params;
  return forwardAuth(request, path, {
    enabled: process.env.NEXT_PUBLIC_AUTH_SAME_ORIGIN === "true",
    api: process.env.NEXT_PUBLIC_API_URL,
    site: process.env.NEXT_PUBLIC_SITE_URL,
  });
}
export const GET = handle;
export const POST = handle;
