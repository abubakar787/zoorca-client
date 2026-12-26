"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AccountGuard } from "./account-guard";
import { fieldClass, FormError } from "./fields";
import { canApply, imageError, type Profile } from "@/lib/auth-model";
import { getApplication, submitApplication, uploadImage } from "@/services/account";
import { ACCOUNT_QUERY_KEY } from "@/hooks/use-account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { container, secondaryLink } from "@/components/shared/styles";

export function ApplicationContent({ profile }: { profile: Profile }) {
  const client = useQueryClient();
  const key = ["private", "seller-application", profile.id] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => getApplication(signal), retry: false });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !file || !canApply(profile) || query.data?.status === "pending") return;
    setError("");
    const invalid = imageError(file);
    if (invalid) { setError(invalid); return; }
    if (name.trim().length < 2 || description.trim().length < 10) { setError("Enter a business name and a description of at least 10 characters."); return; }
    setBusy(true);
    try {
      const id = mediaId ?? (await uploadImage(file, "verification")).id;
      setMediaId(id);
      const application = await submitApplication({ businessName: name.trim(), description: description.trim(), verificationMediaId: id });
      client.setQueryData(key, application);
      await client.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
      setFile(null); setMediaId(null);
      toast.success("Application submitted for review");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not submit application.");
      await query.refetch();
    } finally { setBusy(false); }
  }
  if (query.isPending) return <p role="status">Checking application status…</p>;
  if (query.isError) return <div className="space-y-3"><FormError message="Could not load your application." /><Button onClick={() => query.refetch()}>Retry</Button></div>;
  const item = query.data;
  const allowed = canApply(profile) && item?.status !== "pending";
  return <div className="space-y-5">
    {item && <section className="space-y-2 rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">Latest application</p>
      <h2 className="font-heading text-xl font-bold">{item.businessName}</h2>
      <p className="text-sm font-semibold text-primary capitalize">{item.status}</p>
      {item.status === "pending" && <p className="text-sm">Your application is awaiting admin review. You can continue shopping.</p>}
      {item.status === "rejected" && item.rejectionReason && <p className="text-sm">Review reason: {item.rejectionReason}</p>}
      {item.status === "approved" && <div className="space-y-2"><p className="text-sm">Your seller application has been approved. If your role has not refreshed, sign in again.</p>{profile.role === "seller" && profile.sellerStatus === "approved" && !profile.sellerSuspended && <Link href="/dashboard/seller" className={secondaryLink}>Open seller workspace</Link>}</div>}
      <Button type="button" variant="outline" onClick={() => { void query.refetch(); void client.invalidateQueries({queryKey: ACCOUNT_QUERY_KEY}); }}>Refresh status</Button>
    </section>}
    {allowed ? <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-5 sm:p-7">
      {!item && profile.sellerStatus === "pending" && <p className="text-sm text-muted-foreground">Complete your application below. Admin review starts after you submit the verification document.</p>}
      <label className={fieldClass}>Business name<Input required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} disabled={busy} /></label>
      <label className={fieldClass}>Describe your business<textarea required minLength={10} maxLength={1000} rows={5} value={description} onChange={e => setDescription(e.target.value)} disabled={busy} className="block w-full rounded-lg border border-input bg-background p-3 text-sm" /></label>
      <label className={fieldClass}>Verification document<Input type="file" required accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { setFile(e.target.files?.[0] ?? null); setMediaId(null); }} className="h-auto py-2" /><span className="text-xs font-normal text-muted-foreground">One JPEG, PNG or WebP image, maximum 4 MB. Private upload for authorized review; not displayed on your public profile.</span></label>
      <FormError message={error} />
      <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit for approval"}</Button>
    </form> : !item && <p className="rounded-xl border bg-card p-5 text-sm">Your current account is not eligible to submit a seller application.</p>}
  </div>;
}
export function SellerApplicationPage() {
  return <main className={`${container} py-10`}><div className="mx-auto max-w-2xl space-y-5">
    <Link href="/account" className={secondaryLink}>Back to account</Link>
    <h1 className="font-heading text-3xl font-bold text-brand-plum">Become a Zoorca seller</h1>
    <p className="text-sm text-muted-foreground">Submit your business details. An administrator must approve your application before seller operations are available.</p>
    <AccountGuard path="/seller/apply">{profile => <ApplicationContent key={profile.id} profile={profile} />}</AccountGuard>
  </div></main>;
}
