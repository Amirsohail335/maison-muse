"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updatePassword } from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function PasswordUpdateForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await updatePassword({ password: form.get("password"), confirmation: form.get("confirmation") });
      if ("error" in result) setMessage(result.error);
      else {
        setMessage("Password updated.");
        router.push("/account");
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="block text-sm">New password<Input name="password" type="password" minLength={8} maxLength={128} required /></label>
      <label className="block text-sm">Confirm new password<Input name="confirmation" type="password" minLength={8} maxLength={128} required /></label>
      {message && <p role="status" className="rounded-sm bg-blush p-3 text-sm">{message}</p>}
      <Button disabled={busy} className="w-full">{busy ? "Updating…" : "Update password"}</Button>
    </form>
  );
}
