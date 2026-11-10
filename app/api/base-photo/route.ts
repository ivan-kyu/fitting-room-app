import { checkBasePhoto } from "@/lib/ai/jobs";
import { modelFor } from "@/lib/ai/models";
import { createAdminClient, getViewer } from "@/lib/supabase/server";

export const maxDuration = 60;

/** Checks an uploaded Base Photo. Unless blocked, it becomes the User's Base Photo. */
export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const { profile } = viewer;
  const { path } = (await request.json()) as { path: string };
  // Only the exact key shape the client uploads, inside the caller's own folder (no traversal).
  if (typeof path !== "string" || !new RegExp(`^${profile.id}/base-\\d+\\.jpg$`).test(path)) return new Response(null, { status: 400 });

  const db = createAdminClient();
  const { data: file } = await db.storage.from("private").download(path);
  if (!file) return new Response(null, { status: 404 });

  const result = await checkBasePhoto(modelFor("photoCheck", profile.model_settings), new Uint8Array(await file.arrayBuffer()));

  if (result.verdict === "block") {
    await db.storage.from("private").remove([path]);
  } else {
    await db.from("profiles").update({ base_photo_path: path, base_photo_minor: result.appearsUnder18 }).eq("id", profile.id);
    // The replaced photo is no longer used: Looks already made keep their own images.
    if (profile.base_photo_path && profile.base_photo_path !== path) await db.storage.from("private").remove([profile.base_photo_path]);
  }
  return Response.json({ verdict: result.verdict, issues: result.issues });
}
