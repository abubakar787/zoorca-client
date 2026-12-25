"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot, MessageCircle, Phone, X, Send, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { supportLinks } from "@/config/site";
import { chatWithAssistant, formatPrice } from "@/services/storefront";

type ChatReply = Awaited<ReturnType<typeof chatWithAssistant>>["data"];
type Exchange = { question: string; reply: ChatReply };

export function SupportWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState<"en" | "bn">("en");
  const [history, setHistory] = useState<Exchange[]>([]);
  const mutation = useMutation({
    mutationFn: ({ question, lang }: { question: string; lang: "en" | "bn" }) => chatWithAssistant(question, lang),
    onSuccess: (response, args) => {
      setHistory(items => [...items, { question: args.question, reply: response.data }].slice(-10));
      setMessage("");
    },
  });

  // All three access points live in the root layout, including future dashboard pages.
  return (
    <aside aria-label="Customer support" className="fixed bottom-4 right-3 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && <section aria-label="Zoorca AI shopping assistant" className="mb-1 flex max-h-[min(620px,72dvh)] w-[min(360px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
          <h2 className="flex items-center gap-2 font-semibold"><Bot className="size-5" /> Zoorca AI</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded p-1 hover:bg-white/15"><X className="size-5" /></button>
        </div>
        <div className="overflow-y-auto p-4 text-sm space-y-3" aria-live="polite">
          <p className="rounded-xl bg-secondary p-3">Ask me about public products, buying or selling. Please do not share passwords or payment details.</p>
          {history.map((item, index) => <div key={index} className="space-y-2">
            <p className="ml-6 rounded-xl bg-primary p-3 text-primary-foreground">{item.question}</p>
            <div className="rounded-xl bg-secondary p-3">
              <p className="whitespace-pre-wrap">{item.reply.message}</p>
              {item.reply.products.map(product => <Link key={product.id} href={`/listings/${product.id}`} onClick={() => setOpen(false)} className="mt-2 block rounded-lg border bg-card p-2 hover:text-primary">
                <strong>{product.title}</strong><span className="block text-primary">{formatPrice(product.price, product.currency)}</span>
                <span className="text-xs text-muted-foreground">{product.location}</span>
              </Link>)}
            </div>
          </div>)}
          {mutation.isPending && <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Finding products…</p>}
          {mutation.isError && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-destructive">The assistant is unavailable right now. Try again later or contact us by WhatsApp.</p>}
        </div>
        <form className="space-y-2 border-t p-3" onSubmit={event => {
          event.preventDefault();
          const question = message.trim();
          if (question && !mutation.isPending) mutation.mutate({ question, lang: language });
        }}>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">Reply language
            <select value={language} onChange={e => setLanguage(e.target.value === "bn" ? "bn" : "en")} className="rounded border bg-background px-2 py-1 text-foreground">
              <option value="en">English</option><option value="bn">বাংলা</option>
            </select>
          </label>
          <div className="flex gap-2">
            <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={400} rows={2} required
              aria-label="Message for AI assistant" placeholder="Find leather shoes…" className="min-w-0 flex-1 resize-none rounded-lg border bg-background p-2 text-sm" />
            <Button type="submit" size="icon" disabled={!message.trim() || mutation.isPending} aria-label="Send message"><Send className="size-4" /></Button>
          </div>
        </form>
      </section>}
      <button type="button" id="zoorca-ai-launcher" onClick={() => setOpen(v => !v)} aria-expanded={open} className="flex min-h-11 items-center gap-2 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:-translate-y-0.5">
        <Bot className="size-5" /><span>Ask AI</span>
      </button>
      <a href={supportLinks.whatsapp} target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center rounded-full bg-[#18764A] text-white shadow-lg transition-transform hover:-translate-y-0.5" aria-label="Contact on WhatsApp" title="WhatsApp"><MessageCircle className="size-5" /></a>
      <a href={supportLinks.call} className="grid size-11 place-items-center rounded-full bg-[#35243F] text-white shadow-lg transition-transform hover:-translate-y-0.5" aria-label="Call Zoorca" title="Call Zoorca"><Phone className="size-5" /></a>
    </aside>
  );
}
