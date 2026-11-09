// The text and image-understanding AI jobs. All go through Vercel AI Gateway by model id.
import { generateText, Output } from "ai";
import { z } from "zod";
import { GARMENT_CATEGORIES } from "../domain";

type Image = Uint8Array;

/** One structured call: instructions, optional images, a JSON prompt, a schema. */
async function ask<T extends z.ZodType>(model: string, instructions: string, text: string, schema: T, images: Image[] = []) {
  const { output } = await generateText({
    model,
    instructions,
    output: Output.object({ schema }),
    messages: [
      {
        role: "user",
        content: [...images.map((data) => ({ type: "file" as const, mediaType: "image", data })), { type: "text" as const, text }],
      },
    ],
  });
  return output as z.infer<T>;
}

// Photo check ---------------------------------------------------------------

const photoCheckSchema = z.object({
  issues: z.array(
    z.object({
      code: z.enum(["not_one_person", "not_full_body", "not_facing_camera", "covered", "lighting", "loose_clothes"]),
      message: z.string().describe("One short, calm sentence telling her how to fix it, e.g. 'Your feet are cut off. Step back a little.'"),
    }),
  ),
  appearsUnder18: z.boolean(),
});
const BLOCKING = new Set(["not_one_person", "not_full_body", "not_facing_camera"]);

export async function checkBasePhoto(model: string, photo: Image) {
  const result = await ask(
    model,
    "You check photos people upload to a virtual fitting room. Report only real problems. " +
      "not_one_person: zero or several people. not_full_body: head or feet out of frame. not_facing_camera: not standing and facing the camera. " +
      "covered: arms or a bag, phone or child cover the torso. lighting: too dark or blurry. loose_clothes: very baggy clothes hide the body shape. " +
      "Never comment on the body itself.",
    "Check this photo.",
    photoCheckSchema,
    [photo],
  );
  const blocked = result.issues.filter((i) => BLOCKING.has(i.code));
  return {
    verdict: blocked.length ? ("block" as const) : result.issues.length ? ("warn" as const) : ("ok" as const),
    issues: blocked.length ? blocked : result.issues,
    appearsUnder18: result.appearsUnder18,
  };
}

// Stylist -------------------------------------------------------------------

export async function pickOutfit(
  model: string,
  storeName: string,
  entries: { id: string; kind: string; category: string | null; colors: string[]; description: string }[],
  candidates: string[][],
): Promise<string[]> {
  if (candidates.length === 1) return candidates[0];
  const { index } = await ask(
    model,
    "You are a calm, tasteful stylist. Pick the one outfit that looks most coherent and wearable: colours that go together, " +
      "no clashing patterns, a believable whole look. Answer with its index.",
    JSON.stringify({ store: storeName, entries, outfits: candidates.map((ids, index) => ({ index, ids })) }),
    z.object({ index: z.number().int() }),
  );
  return candidates[index] ?? candidates[Math.floor(Math.random() * candidates.length)];
}

// Catalog check -------------------------------------------------------------

export const catalogCheckSchema = z.object({
  keep: z.boolean().describe("True only for a clear image of women's or unisex clothing usable for a virtual try-on."),
  kind: z.enum(["garment", "outfit_shot"]).describe("garment: one clothing item. outfit_shot: a complete look worn by a person or mannequin."),
  category: z.enum(GARMENT_CATEGORIES).nullable().describe("Required for garment, null for outfit_shot."),
  swimwear: z.boolean().describe("True if the image shows swimwear, also on outfit shots."),
  menswear: z.boolean(),
  colors: z.array(z.string()).max(3),
  description: z.string().describe("Under 12 words, e.g. 'cream linen wrap dress, midi length'."),
});
export type CatalogCheck = z.infer<typeof catalogCheckSchema>;

export async function checkCatalogImage(model: string, image: Image, context: { store: string; title?: string }) {
  return ask(
    model,
    "You curate a clothing catalog for a virtual fitting room. Reject (keep=false): menswear, kidswear, lingerie, bags, jewellery, hats, shoes, " +
      "racks or shelves of many items, storefronts, interiors, banners, logos, text-only graphics, food, beaches, and anything blurry or cropped. " +
      "Keep a single clearly visible garment (flat lay, ghost mannequin or worn by a model) or a complete outfit worn by a person or mannequin.",
    JSON.stringify(context),
    catalogCheckSchema,
    [image],
  );
}

// Store check and summary ---------------------------------------------------

export async function checkStore(model: string, store: { name: string; websiteText: string }) {
  return ask(
    model,
    "Decide whether this shop sells women's or unisex clothing (not only menswear, kidswear, surf hardware, tailoring or souvenirs).",
    JSON.stringify(store),
    z.object({ sellsWomenswear: z.boolean() }),
  );
}

export async function summarizeStore(model: string, store: { name: string; entries: string[]; websiteText?: string }) {
  return ask(
    model,
    "Write two short tags that describe this clothing store's style at a glance. Tag one is about shape or fabric, tag two about colour or mood. " +
      "Each tag is one to three words, sentence case, e.g. 'Relaxed linen' and 'Earthy tones'. If catalog entries are given, " +
      "also pick the index of the entry that best represents the store, preferring an outfit worn by a person.",
    JSON.stringify(store),
    z.object({ vibeTags: z.array(z.string()).length(2), representativeIndex: z.number().int().nullable() }),
  );
}
