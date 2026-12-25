"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { isPublicShareUrl, shareTargets } from "@/lib/product-share";

type Props = { url: string; title: string };

const actionClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function ProductShare({ url, title }: Props) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const publicLink = isPublicShareUrl(url);
  const targets = shareTargets(url, title);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setManual(false);
      toast.success("Product link copied");
    } catch {
      setManual(true);
    }
  }

  async function nativeShare() {
    if (!publicLink || !navigator.share) { await copyLink(); return; }
    try { await navigator.share({ title, text: title, url }); }
    catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) await copyLink();
    }
  }

  const channels = [
    { name: "Facebook", href: targets.facebook, icon: <span aria-hidden="true" className="inline-flex size-4 items-center justify-center rounded-sm bg-[#1877F2] text-sm font-bold leading-none text-white">f</span> },
    { name: "WhatsApp", href: targets.whatsapp, icon: <MessageCircle size={16} aria-hidden="true" /> },
    { name: "LinkedIn", href: targets.linkedin, icon: <span aria-hidden="true" className="inline-flex size-4 items-center justify-center rounded-sm bg-[#0A66C2] text-[10px] font-bold leading-none text-white">in</span> },
    { name: "X", href: targets.x, icon: <span className="text-base leading-none" aria-hidden="true">𝕏</span> },
  ];

  // Keep every action useful in development without sending a dead localhost
  // link to a public social site. Native share allows installed apps on mobile.
  return <section className="space-y-3 border-t border-border pt-5" aria-label="Share this product">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-foreground">Share this product</h2>
      <button type="button" onClick={nativeShare} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <Share2 size={16} aria-hidden="true" /> Share
      </button>
    </div>
    <div className="flex flex-wrap gap-2">
      {channels.map(channel => publicLink
        ? <a key={channel.name} href={channel.href} target="_blank" rel="noopener noreferrer" className={actionClass} aria-label={`Share on ${channel.name}`}>{channel.icon} {channel.name}</a>
        : <button key={channel.name} type="button" disabled title="Configure a public HTTPS frontend URL first" className={`${actionClass} opacity-50 cursor-not-allowed`} aria-label={`Share on ${channel.name} (public website required)`}>{channel.icon} {channel.name}</button>
      )}
      <button type="button" className={actionClass} onClick={copyLink}>
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
    {!publicLink && <p className="text-xs text-muted-foreground">Social previews require a public HTTPS website. Copy link works for local testing.</p>}
    {manual && <label className="block text-xs text-muted-foreground">Copy this product link
      <input readOnly value={url} onFocus={event => event.currentTarget.select()} className="mt-1 block w-full rounded-lg border bg-card p-2 text-sm text-foreground" />
    </label>}
  </section>;
}
