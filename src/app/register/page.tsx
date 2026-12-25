import { Suspense } from "react";
import { AuthForm } from "@/components/account/auth-form";
export const metadata = { title: "Create account", robots: { index: false, follow: true } };
export default function RegisterPage() {
  return <Suspense fallback={<main className="p-10" role="status">Loading registration…</main>}><AuthForm mode="register" /></Suspense>;
}
