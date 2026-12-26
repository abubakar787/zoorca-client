import { z } from "zod";
import { siteConfig } from "@/config/site";
import { applicationSchema, imageError, profileSchema, type Profile } from "@/lib/auth-model";

export const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";
export const recoveryEnabled = process.env.NEXT_PUBLIC_PASSWORD_RECOVERY_ENABLED === "true";

export class AccountError extends Error {
  constructor(public readonly status: number, message: string) { super(message); this.name = "AccountError"; }
}

const errorMessage = (status: number) => status === 401 ? "Please log in again." :
  status === 403 ? "This account does not have access." :
  status === 409 ? "This request conflicts with your current account state." :
  status === 429 ? "Too many requests. Please try again later." :
  "The request could not be completed. Please try again.";

async function request(path: string, options: RequestInit = {}, authCookie = false): Promise<unknown> {
  let response: Response;
  try {
    // Hosted auth uses the storefront route handler for first-party cookies.
    // JWT-protected application APIs continue to use the configured Express origin.
    const origin = authCookie && process.env.NEXT_PUBLIC_AUTH_SAME_ORIGIN === "true" ? "" : siteConfig.apiOrigin;
    response = await fetch(origin + path, {
      ...options, credentials: authCookie ? "include" : "omit", cache: "no-store",
      redirect: "error", signal: options.signal && typeof AbortSignal.any === "function"
        ? AbortSignal.any([options.signal, AbortSignal.timeout(30_000)])
        : options.signal ?? AbortSignal.timeout(30_000),
      headers: { Accept: "application/json", ...options.headers },
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new AccountError(0, "Cannot connect to the account service. Check the API connection and try again.");
  }
  if (!response.ok) {
    const categoryConflict = response.status === 409 && options.method === "DELETE" &&
      /^\/api\/v1\/admin\/categories\/[a-f0-9]{24}$/i.test(path);
    throw new AccountError(response.status, categoryConflict
      ? "This category has linked listings or has changed. Deactivate it instead, or refresh and retry."
      : errorMessage(response.status));
  }
  try { return await response.json(); }
  catch { throw new AccountError(502, "The account service returned an unexpected response."); }
}

const json = (body: object, method = "POST"): RequestInit => ({
  method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

const auth = (route: string, body?: object, signal?: AbortSignal) =>
  request("/api/auth/" + route, { ...(body !== undefined ? json(body) : {}), signal }, true);

/** Get a short-lived JWT from Better Auth's HttpOnly cookie-backed session.
 * JWTs are never persisted in localStorage/sessionStorage or written to logs.
 */
async function getToken(signal?: AbortSignal): Promise<string> {
  const result = z.object({ token: z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/) })
    .safeParse(await auth("token", undefined, signal));
  if (!result.success) throw new AccountError(502, "Invalid session response.");
  return result.data.token;
}

export async function privateRequest<T>(route: string, schema: z.ZodType<T>, options: RequestInit = {}): Promise<T> {
  const token = await getToken(options.signal ?? undefined);
  const result = await request("/api/v1" + route, {
    ...options, headers: { ...options.headers, Authorization: "Bearer " + token },
  });
  const parsed = schema.safeParse(result);
  if (!parsed.success) throw new AccountError(502, "Unexpected account data. Please try again.");
  return parsed.data;
}

const profileResponse = z.object({ success: z.literal(true), data: profileSchema });

export async function getProfile(signal?: AbortSignal): Promise<Profile | null> {
  try { return (await privateRequest("/users/me", profileResponse, { signal })).data; }
  catch (error) {
    if (error instanceof AccountError && error.status === 401) return null;
    throw error;
  }
}

export async function signIn(email: string, password: string, rememberMe: boolean) {
  await auth("sign-in/email", { email, password, rememberMe });
}
export async function register(name: string, email: string, password: string, registrationIntent: "buy" | "sell" = "buy") {
  // Intent is allowed; only the server assigns role and pending status.
  await auth("sign-up/email", { name, email, password, registrationIntent });
}
export async function signOut() { await auth("sign-out", {}); }

export async function startGoogle(callbackPath: string) {
  const redirect = new URL(callbackPath, window.location.origin);
  if (redirect.origin !== window.location.origin) throw new AccountError(400, "Invalid sign-in destination.");
  const result = z.object({ url: z.string().url() }).safeParse(await auth("sign-in/social", {
    provider: "google", callbackURL: redirect.href,
    errorCallbackURL: new URL("/login?oauth=error", window.location.origin).href, disableRedirect: true,
  }));
  if (!result.success) throw new AccountError(502, "Google sign-in could not be started.");
  const target = new URL(result.data.url);
  if (target.origin !== "https://accounts.google.com") throw new AccountError(502, "Unexpected Google sign-in destination.");
  window.location.assign(target.href);
}

export async function updateProfile(data: { name?: string; phone?: string | null; address?: string | null; image?: string | null }) {
  return (await privateRequest("/users/me", profileResponse, json(data, "PATCH"))).data;
}
export async function uploadImage(file: File, purpose: "profile" | "verification" | "product") {
  const error = imageError(file);
  if (error) throw new AccountError(400, error);
  const body = new FormData();
  body.append("image", file);
  const response = await privateRequest("/uploads/" + purpose, z.object({
    success: z.literal(true), data: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/i), purpose: z.literal(purpose), url: z.string().nullable() }),
  }), { method: "POST", body });
  return response.data;
}
export async function uploadProfilePhoto(file: File) {
  const photo = await uploadImage(file, "profile");
  if (!photo.url || !/^https:\/\//i.test(photo.url)) throw new AccountError(502, "The uploaded image has no public HTTPS URL.");
  return updateProfile({ image: photo.url });
}
export async function getApplication(signal?: AbortSignal) {
  return (await privateRequest("/seller-applications/me", z.object({ success: z.literal(true), data: applicationSchema.nullable() }), { signal })).data;
}
export async function submitApplication(data: { businessName: string; description: string; verificationMediaId: string }) {
  return (await privateRequest("/seller-applications", z.object({ success: z.literal(true), data: applicationSchema }), json(data))).data;
}
export async function requestReset(email: string) {
  await auth("request-password-reset", { email, redirectTo: new URL("/reset-password", window.location.origin).href });
}
export async function resetPassword(newPassword: string, token: string) {
  await auth("reset-password", { newPassword, token });
}
export async function changePassword(currentPassword: string, newPassword: string) {
  await auth("change-password", { currentPassword, newPassword, revokeOtherSessions: true });
}
