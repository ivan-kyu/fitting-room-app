import { after } from "next/server";
import { checkLook, pickOutfit } from "@/lib/ai/jobs";
import { modelFor } from "@/lib/ai/models";
import { providerFor, RefusedError, type TryOnItem } from "@/lib/ai/try-on";
import { allOutfits, DAILY_LOOK_LIMIT, outfitKey, startOfBaliDay, type LookView } from "@/lib/domain";
import { createAdminClient, getViewer } from "@/lib/supabase/server";

export const maxDuration = 300;

type Fail = "no_photo" | "limit" | "not_ready" | "fogged";
const fail = (error: Fail, status = 200) => Response.json({ error }, { status });

/** The Look check found that the image is not her in the new clothes; the attempt counts as failed. */
class LookRejected extends Error {
  constructor(
    message: string,
    readonly costUsd: number | null,
  ) {
    super(message);
  }
}

/** Make one Look of the signed-in User from one Store. Retries the same Outfit once, then a different one once. */
export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const { profile } = viewer;
  const { storeId } = (await request.json()) as { storeId: string };
  const db = createAdminClient();

  if (!profile.base_photo_path) return fail("no_photo");
  if (profile.role !== "admin") {
    const { count } = await db
      .from("looks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("status", "ok")
      .gte("created_at", startOfBaliDay().toISOString());
    if ((count ?? 0) >= DAILY_LOOK_LIMIT) return fail("limit");
  }

  const model = modelFor("lookMaker", profile.model_settings);
  const provider = providerFor(model);

  // Every attempt starts from her stored Base Photo, never from an earlier Look.
  const [{ data: store }, { data: allEntries }, { data: history }, basePhotoFile] = await Promise.all([
    db.from("stores").select("id, name").eq("id", storeId).single(),
    db.from("catalog_entries").select("id, kind, category, swimwear, colors, description, image_url").eq("store_id", storeId),
    db.from("looks").select("entry_ids, status, model, user_id").eq("store_id", storeId),
    db.storage.from("private").download(profile.base_photo_path).then(({ data }) => data?.arrayBuffer()),
  ]);
  if (!store || !basePhotoFile) return fail("not_ready");
  const basePhoto = new Uint8Array(basePhotoFile);
  const checkModel = modelFor("lookCheck", profile.model_settings);

  // Entries this model refused twice are skipped; under-18 Base Photos never get swimwear.
  const refusals = new Map<string, number>();
  history?.filter((l) => l.status === "refused" && l.model === model).flatMap((l) => l.entry_ids).forEach((id) => refusals.set(id, (refusals.get(id) ?? 0) + 1));
  const entries = (allEntries ?? []).filter(
    (e) =>
      (refusals.get(e.id) ?? 0) < 2 &&
      !(profile.base_photo_minor && e.swimwear) &&
      (provider.supportsOutfitShots || e.kind === "garment"),
  );

  const outfits = allOutfits(entries);
  if (!outfits.length) return fail("not_ready");
  const used = new Set(history?.filter((l) => l.user_id === profile.id && l.status === "ok").map((l) => outfitKey(l.entry_ids)));
  const fresh = outfits.filter((o) => !used.has(outfitKey(o)));
  const pool = (fresh.length ? fresh : outfits).sort(() => Math.random() - 0.5).slice(0, 30);

  const stylistModel = modelFor("stylist", profile.model_settings);
  const choose = (exclude?: string[]) => {
    const options = pool.filter((o) => !exclude || outfitKey(o) !== outfitKey(exclude));
    return pickOutfit(stylistModel, store.name, entries, options.length ? options : pool).catch(() => options[0] ?? pool[0]);
  };
  const byId = new Map(entries.map((e) => [e.id, e]));
  const images = new Map<string, Uint8Array>();
  const load = async (ids: string[]): Promise<TryOnItem[]> =>
    Promise.all(
      ids.map(async (id) => {
        const e = byId.get(id)!;
        if (!images.has(id)) images.set(id, new Uint8Array(await (await fetch(e.image_url)).arrayBuffer()));
        return { image: images.get(id)!, kind: e.kind as TryOnItem["kind"], category: e.category, description: e.description };
      }),
    );

  const work = (async (): Promise<LookView | null> => {
    const first = await choose();
    const plan = [first, first, null]; // null: ask the Stylist for a different Outfit
    for (const planned of plan) {
      const ids = planned ?? (await choose(first));
      const started = Date.now();
      const row = { user_id: profile.id, store_id: store.id, entry_ids: ids, provider: provider.id, model };
      try {
        const items = await load(ids);
        const result = await provider.makeLook({ model, person: basePhoto, items, userId: profile.id });
        // A failing check retries; a check that errors lets the Look through rather than block her.
        const verdict = await checkLook(checkModel, basePhoto, result.image, items.map((i) => i.image)).catch(() => null);
        if (verdict && !verdict.ok) throw new LookRejected(`look check: ${verdict.reason}`, result.costUsd);
        const id = crypto.randomUUID();
        const path = `${profile.id}/looks/${id}.${result.mediaType.split("/")[1] ?? "png"}`;
        await db.storage.from("private").upload(path, result.image, { contentType: result.mediaType });
        const { data: look } = await db
          .from("looks")
          .insert({ ...row, id, status: "ok", image_path: path, duration_ms: Date.now() - started, cost_usd: result.costUsd })
          .select("id, store_id, entry_ids, created_at, model")
          .single();
        const { data: signed } = await db.storage.from("private").createSignedUrl(path, 3600);
        if (look && signed) {
          return { id: look.id, storeId: look.store_id, entryIds: look.entry_ids, createdAt: look.created_at, model: look.model, imageUrl: signed.signedUrl };
        }
      } catch (e) {
        await db.from("looks").insert({
          ...row,
          status: e instanceof RefusedError ? "refused" : "failed",
          error: String(e instanceof Error ? e.message : e).slice(0, 500),
          duration_ms: Date.now() - started,
          cost_usd: e instanceof LookRejected ? e.costUsd : null,
        });
      }
    }
    return null;
  })();

  after(() => work.catch(() => null)); // finishes and saves even if she leaves
  const look = await work;
  return look ? Response.json({ look }) : fail("fogged");
}
