"use client";

import { useState, type FormEvent } from "react";
import { sendPasswordReset } from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function PasswordResetRequest() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const email = new FormData(event.currentTarget).get("email");
      const result = await sendPasswordReset({ email });
      setMessage("error" in result ? result.error : result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not request a reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="block text-sm">Email address<Input name="email" type="email" required /></label>
      {message && <p role="status" className="rounded-sm bg-blush p-3 text-sm">{message}</p>}
      <Button disabled={busy} className="w-full">{busy ? "Sending…" : "Send reset link"}</Button>
    </form>
  );
}
