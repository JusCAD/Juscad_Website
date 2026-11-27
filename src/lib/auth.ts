import "server-only";

import { redirect } from "next/navigation";
import { getSafeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

export async function getViewer() {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user,
    displayName: profile?.display_name ?? user.user_metadata?.full_name ?? null,
    role: (profile?.role ?? "user") as AppRole,
  };
}

export async function redirectAuthenticatedUser(next?: string) {
  const viewer = await getViewer();
  if (viewer) redirect(getSafeRedirectPath(next));
}

export async function requireUser(next: string = "/settings") {
  const viewer = await getViewer();
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in?next=/admin/blog");
  if (viewer.role !== "admin") redirect("/settings?notice=admin-required");
  return viewer;
}
