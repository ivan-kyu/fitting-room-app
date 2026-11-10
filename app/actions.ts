"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AI_JOBS, type AiJob } from "@/lib/ai/models";
import { createAdminClient, createClient, getViewer } from "@/lib/supabase/server";

async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in");
  return viewer;
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) redirect("/sign-in?error=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}

export async function toggleFavorite(storeId: string, on: boolean) {
  const { supabase, profile } = await requireViewer();
  const { error } = on
    ? // Insert-or-nothing: a plain upsert is ON CONFLICT DO UPDATE, which needs an UPDATE grant favorites does not have.
      await supabase.from("favorites").upsert({ user_id: profile.id, store_id: storeId }, { ignoreDuplicates: true })
    : await supabase.from("favorites").delete().eq("user_id", profile.id).eq("store_id", storeId);
  if (error) throw new Error(error.message);
}

export async function deleteLook(lookId: string) {
  const { supabase } = await requireViewer();
  const { data } = await supabase.from("looks").delete().eq("id", lookId).select("image_path").single();
  if (data?.image_path) await createAdminClient().storage.from("private").remove([data.image_path]);
}

/** Removes her Base Photo. Her Looks stay; the next try-on asks for a new photo. */
export async function deleteBasePhoto() {
  const { profile } = await requireViewer();
  if (!profile.base_photo_path) return;
  const db = createAdminClient();
  const { error } = await db.from("profiles").update({ base_photo_path: null, base_photo_minor: false }).eq("id", profile.id);
  if (error) throw new Error(error.message);
  await db.storage.from("private").remove([profile.base_photo_path]);
}

/** Admins only: which model handles a job for their own account. Empty string resets to the default. */
export async function saveModel(job: AiJob, model: string) {
  const { profile } = await requireViewer();
  if (profile.role !== "admin" || !(job in AI_JOBS)) throw new Error("Not allowed");
  const settings = { ...((profile.model_settings as Record<string, string>) ?? {}) };
  if (model.trim()) settings[job] = model.trim();
  else delete settings[job];
  const { error } = await createAdminClient().from("profiles").update({ model_settings: settings }).eq("id", profile.id);
  if (error) throw new Error(error.message);
}
