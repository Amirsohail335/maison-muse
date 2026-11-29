import { PasswordResetRequest } from "@/components/password-reset-request";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <section className="mx-auto max-w-md px-5 py-16">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Account help</p>
      <h1 className="mt-2 font-serif text-5xl">Reset your password</h1>
      <p className="mt-3 text-sm text-muted-foreground">We’ll send a secure reset link to your email address.</p>
      <PasswordResetRequest />
    </section>
  );
}
