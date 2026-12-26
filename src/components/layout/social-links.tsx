import { Camera, Play } from "lucide-react";
import { siteConfig } from "@/config/site";

/** Only render business profiles supplied by the owner. Do not invent an X handle. */
export function SocialLinks() {
  return (
    <div className="flex flex-wrap gap-2">
      {siteConfig.socials.map((social) => (
        <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer"
          aria-label={social.name} title={social.name}
          className="grid size-9 place-items-center rounded-full border border-current/25 text-sm font-bold transition-colors hover:bg-white/15 focus-visible:outline-2">
          {social.name === "Facebook" ? <span aria-hidden="true" className="text-xl">f</span>
            : social.name === "Instagram" ? <Camera className="size-4" aria-hidden="true" />
            : social.name === "YouTube" ? <Play className="size-4" aria-hidden="true" />
            : social.name === "X" ? <span aria-hidden="true" className="text-lg">𝕏</span>
            : <span aria-hidden="true">in</span>}
        </a>
      ))}
    </div>
  );
}
