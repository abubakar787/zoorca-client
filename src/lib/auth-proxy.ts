// Only expose the existing Better Auth endpoints that our storefront uses.
// Never treat a path, query, header, or redirect from the browser as an
// upstream hostname. The trusted origin pair comes from configuration.
const GET_PATHS = new Set(["token", "get-session", "callback/google", "error"]);
const POST_PATHS = new Set(["sign-in/email", "sign-up/email", "sign-in/social", "sign-out", "request-password-reset", "reset-password", "change-password"]);
const MAX_BODY = 32 * 1024;
const cookieName = /^(?:__Secure-|__Host-)?better-auth\.[a-zA-Z0-9_.-]+=/;
const noStore = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const failure = (status: number) => Response.json({ message: "Authentication service request could not be completed." }, { status, headers: noStore });

function httpsOrigin(input: string | undefined) {
  try {
    const u = new URL(input ?? "");
    return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash && u.pathname === "/" ? u.origin : null;
  } catch { return null; }
}
async function boundedBody(request: Request) {
  if (!request.body) return undefined;
  const reader = request.body.getReader();
  const parts: Uint8Array<ArrayBufferLike>[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); throw new Error("Request too large"); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.byteLength; }
  return out;
}

export async function forwardAuth(
  request: Request, path: string[], config: { enabled: boolean; api?: string; site?: string }, upstreamFetch: typeof fetch = fetch,
): Promise<Response> {
  if (!config.enabled) return failure(404);
  const site = httpsOrigin(config.site), api = httpsOrigin(config.api);
  if (!site || !api || api === site) return failure(503);
  const method = request.method;
  const route = path.join("/");
  if (!(method === "GET" ? GET_PATHS.has(route) : method === "POST" && POST_PATHS.has(route))) return failure(404);
  const incoming = new URL(request.url);
  // Better Auth may redirect a failed OAuth flow to its default error page.
  // Render the existing storefront login error instead of proxying HTML.
  if (route === "error" && method === "GET") {
    return new Response(null, { status: 302, headers: { ...noStore, Location: site + "/login?oauth=error" } });
  }
  if (incoming.search.length > 16_384) return failure(400);
  if (method === "POST") {
    if (request.headers.get("origin") !== site || (/^cross-site$/i).test(request.headers.get("sec-fetch-site") ?? "")) return failure(403);
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) return failure(415);
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return failure(413);
  }
  const target = new URL("/api/auth/" + route, api);
  // Only Google's callback/error and get-session may carry query data.
  if ((route === "callback/google" || route === "error" || route === "get-session") && method === "GET") target.search = incoming.search;
  const headers = new Headers({ Accept: "application/json" });
  if (method === "POST") {
    headers.set("Content-Type", "application/json");
    headers.set("Origin", site);
  }
  // Do not forward unrelated storefront cookies, auth headers, host, forwarded
  // IPs or arbitrary headers. Better Auth remains the session/CSRF authority.
  const cookie = (request.headers.get("cookie") ?? "").split(";").map(s => s.trim()).filter(s => cookieName.test(s)).join("; ");
  if (cookie) headers.set("Cookie", cookie);
  let body: Uint8Array<ArrayBuffer> | undefined;
  try { if (method === "POST") body = await boundedBody(request); }
  catch { return failure(413); }
  try {
    const upstream = await upstreamFetch(target, { method, headers, body, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(25_000) });
    const resultHeaders = new Headers(noStore);
    const contentType = upstream.headers.get("content-type");
    const location = upstream.headers.get("location");
    // API responses are JSON; redirects do not need an HTML response body.
    if (!location && ![204,205,304].includes(upstream.status) && !contentType?.toLowerCase().includes("application/json")) return failure(502);
    if (contentType && !location) resultHeaders.set("Content-Type", contentType);
    if (location) {
      const redirect = new URL(location, site);
      // Never expand OAuth redirects into an open proxy. Google is the only
      // external provider configured by this project.
      if (redirect.username || redirect.password || (redirect.origin !== site && redirect.origin !== "https://accounts.google.com")) return failure(502);
      resultHeaders.set("Location", redirect.href);
    }
    for (const value of upstream.headers.getSetCookie()) {
      if (!cookieName.test(value) || /;\s*domain\s*=/i.test(value)) return failure(502);
      resultHeaders.append("Set-Cookie", value);
    }
    const retry = upstream.headers.get("retry-after");
    if (retry) resultHeaders.set("Retry-After", retry);
    return new Response(location || [204,205,304].includes(upstream.status) ? null : upstream.body,
      { status: upstream.status, headers: resultHeaders });
  } catch { return failure(502); }
}
