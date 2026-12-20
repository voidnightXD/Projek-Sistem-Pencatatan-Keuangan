import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardClient } from "@/components/DashboardClient";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

async function AuthenticatedHome() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

    if (!user) {
      redirect("/login");
    }
  }

  return <DashboardClient />;
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <AuthenticatedHome />
    </Suspense>
  );
}
