"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { primaryLink } from "@/components/shared/styles";
import { useAccount, useAccountActions } from "@/hooks/use-account";
import { emailSchema, nameSchema, passwordSchema, imageError, loginReturnTo, dashboardHome } from "@/lib/auth-model";
import { AccountError, googleEnabled, recoveryEnabled, register, signIn, startGoogle, uploadProfilePhoto } from "@/services/account";
import { AuthShell } from "./auth-shell";
import { fieldClass, FormError, PasswordField } from "./fields";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register";
  const params = useSearchParams();
  const router = useRouter();
  const account = useAccount();
  const { establishSession, updateCache } = useAccountActions();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(true);
  const [intent, setIntent] = useState<"buy" | "sell">(params.get("intent") === "sell" ? "sell" : "buy");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState(params.get("oauth") === "error" ? "Google sign-in was not completed. Try again or use email." : "");
  const destination = loginReturnTo(params.get("next"), intent);
  const alternateQuery = intent === "sell" ? "?intent=sell" : params.get("next") ? "?next=" + encodeURIComponent(destination) : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const validEmail = emailSchema.safeParse(email.trim());
    if (!validEmail.success) { setError("Enter a valid email address."); return; }
    if (registering) {
      const validName = nameSchema.safeParse(name);
      const validPassword = passwordSchema.safeParse(password);
      if (!validName.success) { setError(validName.error.issues[0].message); return; }
      if (!validPassword.success) { setError(validPassword.error.issues[0].message); return; }
      if (password !== confirm) { setError("Passwords do not match."); return; }
      if (!photo) { setError("Choose a profile image."); return; }
      const invalid = imageError(photo);
      if (invalid) { setError(invalid); return; }
    }
    setBusy(true);
    try {
      if (registering) {
        await register(name.trim(), validEmail.data, password, intent);
        setCreated(true);
      } else await signIn(validEmail.data, password, remember);
      const profile = await establishSession();
      if (registering && photo) {
        try { updateCache(await uploadProfilePhoto(photo)); }
        catch {
          toast.warning("Account created. Your photo could not be saved; add it in Account settings.");
          router.replace("/account");
          return;
        }
      }
      toast.success(registering ? "Welcome to Zoorca" : "You are signed in");
      router.replace(destination === "/dashboard" ? dashboardHome(profile) : destination);
      router.refresh();
    } catch (failure) {
      // Never reveal whether a particular email exists.
      if (failure instanceof AccountError && [400, 401, 404, 409, 422].includes(failure.status)) {
        setError(registering ? "Could not complete registration. Check your details or try logging in." : "Could not log in. Check your email and password.");
      } else setError(failure instanceof Error ? failure.message : "The request could not be completed.");
    } finally { setBusy(false); }
  }
  async function google() {
    if (busy) return;
    setBusy(true); setError("");
    try { await startGoogle(destination); }
    catch { setError("Google sign-in could not start. Check the configured provider or use email."); setBusy(false); }
  }

  return <AuthShell title={registering ? "Make style your own." : "Welcome back."}
    description={registering ? "Create your Zoorca account to discover, buy and sell fashion." : "Log in to manage your account and continue shopping."}>
    {account.isPending ? <p role="status" className="text-sm text-muted-foreground">Checking your session…</p>
    : account.isSuccess && account.data ? <div className="space-y-4">
      <p className="text-sm">You are signed in as <strong>{account.data.name}</strong>.</p>
      <Link href={destination === "/dashboard" ? dashboardHome(account.data) : destination} className={primaryLink}>Continue {intent === "sell" || destination === "/seller/apply" ? "to seller application" : destination === "/dashboard" ? "to dashboard" : destination === "/account" ? "to your account" : "shopping"}</Link>
    </div> : <>
      {account.isError && <p className="mb-3 text-sm text-muted-foreground">Could not check your existing session. You can retry by signing in.</p>}
      {googleEnabled && <div className="mb-5 space-y-3">
        <Button type="button" variant="outline" onClick={google} disabled={busy || created} className="h-12 w-full gap-3">
          <span aria-hidden="true" className="text-lg font-bold text-[#4285f4]">G</span> Continue with Google
        </Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" /></div>
      </div>}
      <form className="space-y-4" onSubmit={submit}>
        {registering && <>
          <fieldset disabled={busy || created} className="space-y-2">
            <legend className="text-sm font-medium">I want to</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["buy", "sell"] as const).map(value => <label key={value} className={`cursor-pointer rounded-lg border p-3 text-sm ${intent === value ? "border-primary bg-accent" : "border-border"}`}>
                <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} className="mr-2 accent-primary" />
                {value === "buy" ? "Shop fashion" : "Start selling"}
              </label>)}
            </div>
            {intent === "sell" && <p className="text-xs text-muted-foreground">Your account starts as a pending seller. Complete verification before selling.</p>}
          </fieldset>
          <label className={fieldClass}>Full name<Input required maxLength={80} autoComplete="name" className="h-12" value={name} onChange={e => setName(e.target.value)} disabled={busy || created} /></label>
        </>}
        <label className={fieldClass}>Email address<Input type="email" autoComplete="email" required maxLength={254} className="h-12" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} disabled={busy || created} /></label>
        <PasswordField label="Password" required maxLength={128} autoComplete={registering ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} disabled={busy || created} />
        {registering ? <>
          <p className="text-xs text-muted-foreground">At least 8 characters, with uppercase and lowercase letters.</p>
          <PasswordField label="Confirm password" required autoComplete="new-password" maxLength={128} value={confirm} onChange={e => setConfirm(e.target.value)} disabled={busy || created} />
          <label className={fieldClass}>Profile image
            <Input type="file" accept="image/jpeg,image/png,image/webp" required disabled={busy || created} onChange={e => setPhoto(e.target.files?.[0] ?? null)} className="h-auto py-2" />
            <span className="text-xs font-normal text-muted-foreground">JPEG, PNG or WebP, maximum 4 MB. Your profile photo is public.</span>
          </label>
        </> : <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="accent-primary" /> Remember me</label>
          {recoveryEnabled && <Link href="/forgot-password" className="font-medium text-primary hover:underline">Forgot password?</Link>}
        </div>}
        <FormError message={error} />
        {created && <p className="text-sm text-muted-foreground">Your account has been created. Continue using <Link href={"/login" + alternateQuery} className="font-semibold text-primary underline">Log in</Link> if the session could not be confirmed.</p>}
        <Button type="submit" className="h-12 w-full font-semibold" disabled={busy || created}>{busy ? "Please wait…" : registering ? "Create account" : "Log in"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {registering ? "Already have an account?" : "New to Zoorca?"}{" "}
        <Link href={(registering ? "/login" : "/register") + alternateQuery} className="font-semibold text-primary hover:underline">{registering ? "Log in" : "Create an account"}</Link>
      </p>
    </>}
  </AuthShell>;
}
