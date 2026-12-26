"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAccountActions } from "@/hooks/use-account";
import { canApply, dashboardHome, nameSchema, passwordSchema, roleLabel, imageError, type Profile } from "@/lib/auth-model";
import { changePassword, updateProfile, uploadProfilePhoto } from "@/services/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { RecoveryPreferences } from "@/components/commerce/recovery-consent";
import { AccountGuard } from "./account-guard";
import { AccountAvatar } from "./account-avatar";
import { fieldClass, FormError, PasswordField } from "./fields";

export function ProfileEditor({ profile }: { profile: Profile }) {
  const { updateCache } = useAccountActions();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!nameSchema.safeParse(name).success) { setError("Enter a name between 2 and 80 characters."); return; }
    if (phone.trim() && !/^\+?[0-9][0-9 ()-]{6,24}$/.test(phone.trim())) { setError("Enter a valid phone number."); return; }
    if (address.trim() && (address.trim().length < 3 || address.trim().length > 300)) { setError("Address must be between 3 and 300 characters."); return; }
    setBusy(true);
    try { updateCache(await updateProfile({ name: name.trim(), phone: phone.trim() || null, address: address.trim() || null })); toast.success("Profile updated"); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not update your profile."); }
    finally { setBusy(false); }
  }
  async function upload() {
    if (!photo || busy) return;
    setError("");
    const invalid = imageError(photo);
    if (invalid) { setError(invalid); return; }
    setBusy(true);
    try { updateCache(await uploadProfilePhoto(photo)); setPhoto(null); toast.success("Profile photo updated"); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not update your photo."); }
    finally { setBusy(false); }
  }
  return <section className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
    <h2 className="font-heading text-2xl font-bold">Personal information</h2>
    <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
      <AccountAvatar key={profile.image ?? "empty"} profile={profile} large />
      <div className="min-w-0 flex-1 space-y-2">
        <label className={fieldClass}>Profile photo<Input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => setPhoto(e.target.files?.[0] ?? null)} className="h-auto py-2" /></label>
        <Button type="button" variant="outline" disabled={!photo || busy} onClick={upload}>Upload photo</Button>
      </div>
    </div>
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={fieldClass}>Full name<Input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className={fieldClass}>Email address<Input type="email" value={profile.email} readOnly aria-readonly="true" /></label>
        <label className={fieldClass}>Phone number<Input type="tel" value={phone} maxLength={25} onChange={e => setPhone(e.target.value)} /></label>
        <label className={fieldClass}>Address<Input value={address} maxLength={300} onChange={e => setAddress(e.target.value)} /></label>
      </div>
      <FormError message={error} />
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
    </form>
    {profile.role!=="admin"&&!profile.isBanned&&<RecoveryPreferences key={profile.id} profile={profile}/>}
  </section>;
}
export function PasswordEditor() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const valid = passwordSchema.safeParse(next);
    if (!valid.success) { setError(valid.error.issues[0].message); return; }
    if (next !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    try { await changePassword(current, next); setCurrent(""); setNext(""); setConfirm(""); toast.success("Password changed. Other sessions revoked."); }
    catch { setError("Could not change password. Check your current password. Google-only accounts use Google account settings."); }
    finally { setBusy(false); }
  }
  return <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
    <h2 className="font-heading text-2xl font-bold">Password & security</h2>
    <p className="mt-2 text-sm text-muted-foreground">For email/password accounts. Changing your password signs out your other sessions.</p>
    <form onSubmit={save} className="mt-5 grid gap-4 sm:max-w-md">
      <PasswordField label="Current password" required autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} />
      <PasswordField label="New password" required autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} />
      <PasswordField label="Confirm new password" required autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} />
      <FormError message={error} />
      <Button type="submit" disabled={busy} className="w-fit">{busy ? "Updating…" : "Change password"}</Button>
    </form>
  </section>;
}
function AccountContent({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { logout } = useAccountActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function exit() {
    setBusy(true); setError("");
    try { await logout(); router.replace("/"); router.refresh(); toast.success("Logged out"); }
    catch { setError("Could not log out. Try again."); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="h-fit space-y-5 rounded-2xl border bg-card p-6">
      <AccountAvatar key={profile.image ?? "none"} profile={profile} large />
      <div><h1 className="break-words font-heading text-2xl font-bold">{profile.name}</h1><p className="mt-1 break-all text-sm text-muted-foreground">{profile.email}</p></div>
      <p className="inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">{roleLabel(profile)}</p>
      <div className="grid gap-2 border-t border-border pt-4">
        {!profile.isBanned && <Link href={dashboardHome(profile)} className={primaryLink}>{profile.role === "admin" ? "Admin dashboard" : profile.role === "seller" ? "Seller workspace" : "Buyer dashboard"}</Link>}
        <Link href="/listings" className={secondaryLink}>Explore listings</Link>
        {profile.role !== "admin" && !profile.isBanned && <>
          {profile.role === "seller" && <Link href="/dashboard/user" className={secondaryLink}>Buyer dashboard</Link>}
          <Link href="/cart" className={secondaryLink}>Shopping cart</Link>
          <Link href="/wishlist" className={secondaryLink}>My wishlist</Link>
          <Link href="/orders" className={secondaryLink}>My orders</Link>
          <Link href="/payments" className={secondaryLink}>Payment history</Link>
        </>}
        {(canApply(profile) || profile.sellerStatus !== null) && profile.role !== "admin" && <Link href="/seller/apply" className={primaryLink}>{profile.sellerStatus ? "Seller application" : "Start selling"}</Link>}
        <Button variant="outline" onClick={exit} disabled={busy}>{busy ? "Logging out…" : "Log out"}</Button>
      </div>
      <FormError message={error} />
    </aside>
    <div className="space-y-6"><ProfileEditor key={profile.id} profile={profile} /><PasswordEditor /></div>
  </div>;
}
export function AccountPage() {
  return <main className={`${container} py-10 min-h-[50vh]`}><AccountGuard path="/account">{profile => <AccountContent key={profile.id} profile={profile} />}</AccountGuard></main>;
}
