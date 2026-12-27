"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Phone, X, Send, Loader2, ArrowUpRight, RotateCcw, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { supportLinks } from "@/config/site";
import { AssistantRequestError, chatWithAssistant } from "@/services/storefront";
import { assistantBrowseHref, assistantError, assistantFilterLabels } from "@/lib/ai-shopping-model";
import { AiProductCard } from "./ai-product-card";
import { useCart } from "@/hooks/use-cart";
import { useAccount } from "@/hooks/use-account";
import type { AiFilters } from "@/types/catalog";

type ChatReply = Awaited<ReturnType<typeof chatWithAssistant>>["data"];
type Exchange = { id: number; question: string; reply: ChatReply; language: "en" | "bn" };
const prompts = {
  en: ["Black shoes under ৳2500", "Three-piece under ৳3000", "New sarees", "How do I become a seller?"],
  bn: ["২৫০০ টাকার মধ্যে কালো জুতা", "৩০০০ টাকার মধ্যে থ্রি-পিস", "নতুন শাড়ি দেখান", "কীভাবে বিক্রেতা হব?"],
};

export function SupportWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState<"en" | "bn">("en");
  const [history, setHistory] = useState<Exchange[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ question: string; status?: number } | null>(null);
  const [filters, setFilters] = useState<AiFilters>();
  const reducedMotion = useReducedMotion();
  const account = useAccount();
  const cart = useCart();
  const active = useRef<AbortController | null>(null);
  const counter = useRef(0);
  const scroll = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const bn = language === "bn";

  useEffect(() => {
    if (open && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [open, history, pending, failure]);

  useEffect(() => () => { active.current?.abort(); }, []);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }
  function reset() {
    active.current?.abort();
    active.current = null;
    setPending(null); setFailure(null); setMessage(""); setHistory([]); setFilters(undefined);
  }
  async function send(question: string) {
    const clean = question.trim();
    if (!clean || clean.length > 400 || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(clean); setFailure(null); setMessage("");
    try {
      const response = await chatWithAssistant(clean, language, filters, controller.signal);
      if (active.current !== controller) return;
      const reply = response.data;
      const id = ++counter.current;
      setHistory(items => [...items, { id, question: clean, reply, language }].slice(-8));
      if (reply.filters) setFilters(reply.filters);
    } catch (error) {
      if (active.current !== controller || controller.signal.aborted) return;
      setFailure({ question: clean, status: error instanceof AssistantRequestError ? error.status : undefined });
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(null);
      }
    }
  }

  return <aside aria-label="Customer support" className="fixed bottom-3 right-3 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
    <AnimatePresence>
      {open && <motion.section
        id="zoorca-ai-panel"
        initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: reducedMotion ? 0 : 0.2 }}
        aria-label="Zoorca AI shopping assistant"
        onKeyDown={event => { if (event.key === "Escape") close(); }}
        className="flex h-[min(660px,calc(100dvh-5rem))] sm:h-[min(660px,calc(100dvh-10rem))] min-h-0 w-[min(430px,calc(100vw-1.5rem))] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
      >
        <header className="shrink-0 bg-[#35243F] text-white">
          <div className="flex items-center gap-3 p-4">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10"><Sparkles className="size-6" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1"><h2 className="text-base font-semibold">Zoorca AI</h2><p className="text-xs text-white/75">{bn ? "আপনার ব্যক্তিগত শপিং সহকারী" : "Your personal shopping assistant"}</p></div>
            <button type="button" onClick={reset} aria-label={bn ? "নতুন চ্যাট" : "New conversation"} title={bn ? "নতুন চ্যাট" : "New conversation"} className="grid size-9 place-items-center rounded-xl hover:bg-white/15 focus-visible:outline-2"><RotateCcw className="size-4" /></button>
            <button type="button" onClick={close} aria-label={bn ? "বন্ধ করুন" : "Close assistant"} className="grid size-9 place-items-center rounded-xl hover:bg-white/15 focus-visible:outline-2"><X className="size-5" /></button>
          </div>
          <div role="group" aria-label="Reply language" className="mx-4 mb-3 flex w-fit rounded-full border border-white/20 bg-white/5 p-1">
            {(["en", "bn"] as const).map(lang => <button key={lang} type="button" aria-pressed={language === lang} onClick={() => setLanguage(lang)} className={"rounded-full px-4 py-1.5 text-xs font-semibold transition-colors " + (language === lang ? "bg-white text-[#35243F]" : "text-white/85 hover:bg-white/15")}>{lang === "en" ? "English" : "বাংলা"}</button>)}
          </div>
        </header>
        <div ref={scroll} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-4">
          {!history.length && !pending && !failure && <div className="space-y-4">
            <div className="rounded-2xl border border-primary/10 bg-accent/60 p-4">
              <p className="font-heading text-2xl font-bold text-primary">{bn ? "আজ কী খুঁজছেন?" : "Find your next favourite."}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{bn ? "পণ্যের ধরন, সাইজ, রং ও বাজেট বলুন। আমি Zoorca-র উপলভ্য পণ্য থেকে খুঁজে দেব।" : "Tell me your style, size, colour and budget. I'll search currently available Zoorca listings."}</p>
            </div>
            <p className="text-xs font-medium text-muted-foreground">{bn ? "এই প্রশ্নগুলো দিয়ে শুরু করুন" : "Try asking"}</p>
            <div className="grid grid-cols-2 gap-2">
              {prompts[language].map(prompt => <button key={prompt} type="button" onClick={() => void send(prompt)} className="flex min-h-16 items-center justify-between gap-1.5 rounded-xl border bg-background p-3 text-left text-xs font-medium leading-relaxed transition-colors hover:border-primary/50 hover:bg-accent">{prompt}<ArrowUpRight className="size-3.5 shrink-0 text-primary" /></button>)}
            </div>
          </div>}
          {history.map(item => <div key={item.id} className="space-y-2">
            <p className="ml-8 break-words rounded-2xl rounded-br-sm bg-primary px-3 py-2.5 text-sm text-primary-foreground">{item.question}</p>
            <div className="space-y-3 rounded-2xl rounded-tl-sm bg-muted/60 p-3">
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{item.reply.message}</p>
              {item.reply.filters && <div className="flex flex-wrap gap-1.5" aria-label="Applied search filters">{assistantFilterLabels(item.reply.filters, item.language).map((label, i) => <span key={i + ":" + label} className="max-w-full break-words rounded-full border border-primary/15 bg-card px-2.5 py-1 text-[11px] text-primary">{label}</span>)}</div>}
              {item.reply.products.map(product => <AiProductCard key={product.id} product={product} language={item.language} onNavigate={close} account={account} cart={cart} />)}
              {item.reply.filters && <Link href={assistantBrowseHref(item.reply.filters)} onClick={close} className="flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-card p-2.5 text-xs font-semibold text-primary hover:bg-accent">{item.language === "bn" ? "এই ফিল্টারে সব পণ্য দেখুন" : "Browse all matching listings"} <ArrowUpRight className="size-3.5" /></Link>}
              {item.reply.kind === "empty" && <Link href="/listings" onClick={close} className="block text-center text-xs font-semibold text-primary underline underline-offset-4">{item.language === "bn" ? "ফিল্টার ছাড়া সব পণ্য দেখুন" : "Browse all products without filters"}</Link>}
            </div>
          </div>)}
          {pending && <div className="space-y-2"><p className="ml-8 break-words rounded-2xl rounded-br-sm bg-primary px-3 py-2.5 text-sm text-primary-foreground">{pending}</p><p role="status" className="flex items-center gap-2 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground"><Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />{bn ? "পণ্য খুঁজছি…" : "Searching the catalog…"}</p></div>}
          {failure && <div className="space-y-2 rounded-xl border border-border bg-card p-3 text-xs"><p className="break-words font-medium">{failure.question}</p><p role="alert" className="leading-relaxed text-muted-foreground">{assistantError(failure.status, language)}</p><div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { if (failure.status === 400) { setMessage(failure.question); setFailure(null); } else void send(failure.question); }} className="font-semibold text-primary hover:underline">{failure.status === 400 ? (bn ? "প্রশ্ন সংশোধন" : "Edit question") : (bn ? "আবার চেষ্টা" : "Retry")}</button>
            <Link href="/listings" onClick={close} className="font-semibold text-primary hover:underline">{bn ? "সব পণ্য" : "Browse listings"}</Link>
          </div></div>}
          <div role="status" aria-live="polite" className="sr-only">{history.at(-1)?.reply.message ?? ""}</div>
        </div>
        <form className="shrink-0 space-y-2 border-t bg-card p-3" onSubmit={event => { event.preventDefault(); void send(message); }}>
          <div className="flex items-end gap-2">
            <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={400} rows={2} aria-label={bn ? "আপনার প্রশ্ন" : "Message for AI assistant"} placeholder={bn ? "যেমন: ৪২ সাইজের কালো জুতা" : "e.g. Black shoes, size 42…"} className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-input bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
            <button type="submit" disabled={!message.trim() || !!pending} aria-label={bn ? "পাঠান" : "Send message"} className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Send className="size-5" /></button>
          </div>
          <p className="text-[10px] leading-relaxed text-muted-foreground">{bn ? "ব্যক্তিগত বা পেমেন্ট তথ্য লিখবেন না। পণ্যের মূল্য ও প্রাপ্যতা checkout-এ যাচাই হবে।" : "Don't share private or payment details. Price and availability are rechecked at checkout."}</p>
        </form>
      </motion.section>}
    </AnimatePresence>
    <button ref={launcher} type="button" id="zoorca-ai-launcher" onClick={() => setOpen(v => !v)} aria-controls="zoorca-ai-panel" aria-expanded={open} className="flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:-translate-y-0.5 motion-reduce:transform-none">
      {open ? <X className="size-5" /> : <Bot className="size-5" />}<span>{open ? (bn ? "বন্ধ" : "Close AI") : "Ask AI"}</span>
    </button>
    <a href={supportLinks.whatsapp} target="_blank" rel="noopener noreferrer" className={(open ? "hidden sm:grid" : "grid") + " size-11 place-items-center rounded-full bg-[#18764A] text-white shadow-lg transition-transform hover:-translate-y-0.5 motion-reduce:transform-none"} aria-label="Contact on WhatsApp" title="WhatsApp"><MessageCircle className="size-5" /></a>
    <a href={supportLinks.call} className={(open ? "hidden sm:grid" : "grid") + " size-11 place-items-center rounded-full bg-[#35243F] text-white shadow-lg transition-transform hover:-translate-y-0.5 motion-reduce:transform-none"} aria-label="Call Zoorca" title="Call Zoorca"><Phone className="size-5" /></a>
  </aside>;
}
