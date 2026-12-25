import { Suspense } from "react";
import { AuthForm } from "@/components/account/auth-form";
export const metadata = { title: "Log in", robots: { index: false, follow: true } };
export default function LoginPage() {
  return <Suspense fallback={<main className="p-10" role="status">Loading login…</main>}><AuthForm mode="login" /></Suspense>;
}
