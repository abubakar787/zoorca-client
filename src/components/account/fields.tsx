"use client";

import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";

export const fieldClass = "block space-y-1.5 text-sm font-medium";
export function PasswordField({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  const [visible, setVisible] = useState(false);
  return <label className={fieldClass}>
    <span>{label}</span>
    <span className="relative block">
      <Input {...props} type={visible ? "text" : "password"} className="h-12 pr-16" />
      <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(v => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-1 text-xs font-medium text-primary focus-visible:outline-2">{visible ? "Hide" : "Show"}</button>
    </span>
  </label>;
}
export function FormError({ message }: { message: string }) {
  return message ? <p role="alert" className="rounded-lg border border-destructive/35 bg-destructive/5 px-3 py-2 text-sm text-destructive">{message}</p> : null;
}
