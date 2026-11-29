import { LoginForm } from "@/components/login-form";
import { isDemo } from "@/lib/supabase/config";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  return <LoginForm next={params.next ?? "/account"} error={params.error} demo={isDemo} />;
}
