"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { emailSchema, passwordSchema } from "@/lib/auth-model";
import { requestReset, resetPassword, recoveryEnabled } from "@/services/account";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { primaryLink } from "@/components/shared/styles";
import { ACCOUNT_QUERY_KEY } from "@/hooks/use-account";
import { AuthShell } from "./auth-shell";
import { fieldClass, FormError, PasswordField } from "./fields";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || sent || !recoveryEnabled) return;
    setError("");
    if (!emailSchema.safeParse(email.trim()).success) { setError("Enter a valid email address."); return; }
    setBusy(true);
    try { await requestReset(email.trim()); setSent(true); }
    catch { setError("Could not request a reset. Please try again later."); }
    finally { setBusy(false); }
  }
  return <AuthShell title="Reset your password" description="Enter the email address associated with your account.">
    {!recoveryEnabled ? <p className="text-sm text-muted-foreground">Email password recovery is not enabled for this deployment.</p>
     : sent ? <p role="status" className="rounded-xl bg-accent p-4 text-sm">If this email is eligible for password recovery, reset instructions will be sent. Check your inbox and spam folder.</p>
     : <form onSubmit={submit} className="space-y-4">
      <label className={fieldClass}>Email address<Input type="email" autoComplete="email" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Requesting…" : "Request reset link"}</Button>
     </form>}
    <Link href="/login" className="mt-5 inline-flex font-semibold text-sm text-primary hover:underline">Back to login</Link>
  </AuthShell>;
}

export function ResetPasswordForm() {
  const client = useQueryClient();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    // Reset tokens arrive in a URL fragment. Remove it immediately; never log, persist or include in referrers.
    const raw = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (raw && /^[A-Za-z0-9_-]{8,512}$/.test(raw)) setToken(raw);
    else setToken(old => old === undefined ? null : old);
    window.history.replaceState(window.history.state, "", "/reset-password");
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || done || !token) return;
    setError("");
    const validated = passwordSchema.safeParse(next);
    if (!validated.success) { setError(validated.error.issues[0].message); return; }
    if (next !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      await resetPassword(next, token);
      setToken(null); setNext(""); setConfirm(""); setDone(true);
      await client.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
      await client.cancelQueries({ queryKey: ["private"] });
      client.removeQueries({ queryKey: ["private"] });
      client.setQueryData(ACCOUNT_QUERY_KEY, null);
    } catch { setError("Unable to reset password. Your link may have expired or already been used."); }
    finally { setBusy(false); }
  }
  return <AuthShell title="Choose a new password" description="Use a new, strong password for your account.">
    {done ? <div className="space-y-4"><p role="status" className="text-sm">Your password has been reset. Log in using the new password.</p><Link href="/login" className={primaryLink}>Log in</Link></div>
      : token === undefined ? <p role="status">Checking reset link…</p>
      : !token ? <div className="space-y-4"><p className="text-sm text-muted-foreground">Open the reset link from your email, or request a new link.</p><Link href="/forgot-password" className={primaryLink}>Request another link</Link></div>
      : <form onSubmit={submit} className="space-y-4">
        <PasswordField label="New password" required autoComplete="new-password" maxLength={128} value={next} onChange={e => setNext(e.target.value)} />
        <PasswordField label="Confirm new password" required autoComplete="new-password" maxLength={128} value={confirm} onChange={e => setConfirm(e.target.value)} />
        <FormError message={error} />
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Resetting…" : "Reset password"}</Button>
      </form>}
  </AuthShell>;
}
