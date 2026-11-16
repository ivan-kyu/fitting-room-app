import { redirect } from "next/navigation";
import { FittingRoom } from "@/components/fitting-room";
import type { LookView, StoreView } from "@/lib/domain";
import { getViewer } from "@/lib/supabase/server";

export default async function Home() {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in");
  const { supabase, profile } = viewer;

  const [{ data: stores }, { data: favorites }, { data: looks }] = await Promise.all([
    supabase.from("stores").select("id, name, area, lat, lng, website, maps_url, thumbnail_url, vibe_tags, catalog_entries(count)"),
    supabase.from("favorites").select("store_id").order("created_at", { ascending: false }),
    supabase
      .from("looks")
      .select("id, store_id, entry_ids, created_at, model, image_path")
      .eq("status", "ok")
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const paths = [profile.base_photo_path, ...(looks ?? []).map((l) => l.image_path)].filter((p): p is string => !!p);
  const { data: signed } = paths.length ? await supabase.storage.from("private").createSignedUrls(paths, 3600) : { data: [] };
  const url = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  const storeViews: StoreView[] = (stores ?? []).map(({ catalog_entries, ...s }) => ({
    ...s,
    entryCount: (catalog_entries as unknown as { count: number }[])[0]?.count ?? 0,
  }));
  const lookViews: LookView[] = (looks ?? [])
    .filter((l) => l.image_path && url.get(l.image_path))
    .map((l) => ({ id: l.id, storeId: l.store_id, entryIds: l.entry_ids, createdAt: l.created_at, model: l.model, imageUrl: url.get(l.image_path!)! }));

  return (
    <FittingRoom
      me={{
        id: profile.id,
        email: profile.email,
        isAdmin: profile.role === "admin",
        basePhotoUrl: profile.base_photo_path ? (url.get(profile.base_photo_path) ?? null) : null,
        modelSettings: (profile.model_settings as Record<string, string>) ?? {},
      }}
      stores={storeViews}
      favoriteIds={(favorites ?? []).map((f) => f.store_id)}
      looks={lookViews}
    />
  );
}
