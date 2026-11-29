import "server-only";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

export async function serverClient(writable = false) {
  const store = await cookies();
  const { url, key } = supabaseConfig();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: ((values) => {
        // Middleware refreshes cookies for read-only Server Components.
        if (writable) values.forEach(({ name, value, options }) => store.set(name, value, options));
      }) satisfies SetAllCookies,
    },
  });
}
