import { ResetPasswordForm } from "@/components/account/recovery-forms";
export const metadata = { title: "Reset password", referrer: "no-referrer" as const, robots: { index: false, follow: false } };
export default function Page() { return <ResetPasswordForm />; }
