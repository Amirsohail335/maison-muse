import { PasswordUpdateForm } from "@/components/password-update-form";
import { requireUser } from "@/lib/data";

export const metadata = { title: "Choose a new password" };

export default async function PasswordPage() {
  await requireUser("/account/password");
  return (
    <section className="mx-auto max-w-md px-5 py-16">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Account security</p>
      <h1 className="mt-2 font-serif text-5xl">Choose a new password</h1>
      <PasswordUpdateForm />
    </section>
  );
}
