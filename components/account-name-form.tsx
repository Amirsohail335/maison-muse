"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateDisplayName } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AccountNameForm({ initialName = "" }: { initialName?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(form: FormData) {
    setError("");
    setSaved(false);
    const result = await updateDisplayName({ full_name: String(form.get("full_name") ?? "") });
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <div>
      <p className="font-medium">Update your display name</p>
      <p className="mt-1 text-sm text-muted-foreground">
        This name appears in your account greeting and the site header. It does not change your email.
      </p>
      <form action={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="w-full text-sm sm:max-w-sm">
          Name
          <Input
            name="full_name"
            autoComplete="name"
            defaultValue={initialName}
            required
            minLength={2}
            maxLength={80}
            className="mt-2"
          />
        </label>
        <Button type="submit" className="w-full rounded-full sm:w-auto">Save name</Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="mt-3 text-sm text-green-800">Your name has been saved.</p>}
    </div>
  );
}
