"use client";
import { useState } from "react";
import Image from "next/image";
import { initials, type Profile } from "@/lib/auth-model";

export function AccountAvatar({ profile, large = false }: { profile: Profile; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const url = profile.image;
  const size = large ? 88 : 36;
  return <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-accent text-primary font-bold ${large ? "size-22 min-h-[88px] min-w-[88px] text-xl" : "size-9 text-xs"}`}>
    {url && /^https:\/\//i.test(url) && !failed
      ? <Image src={url} alt="" width={size} height={size} unoptimized className="h-full w-full object-cover" onError={() => setFailed(true)} />
      : initials(profile.name)}
  </span>;
}
