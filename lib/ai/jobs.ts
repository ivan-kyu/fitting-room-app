// The text and image-understanding AI jobs. All go through Vercel AI Gateway by model id.
import { generateText, Output } from "ai";
import { z } from "zod";
import { GARMENT_CATEGORIES } from "../domain";

type Image = Uint8Array;

/** One structured call: instructions, the message as text and images in order, a schema. */
async function ask<T extends z.ZodType>(model: string, instructions: string, parts: (string | Image)[], schema: T) {
  const { output } = await generateText({
    model,
    instructions,
    output: Output.object({ schema }),
    messages: [
      {
        role: "user",
        content: parts.map((part) =>
          typeof part === "string" ? { type: "text" as const, text: part } : { type: "file" as const, mediaType: "image", data: part },
        ),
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
    [photo, "Check this photo."],
    photoCheckSchema,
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
    [JSON.stringify({ store: storeName, entries, outfits: candidates.map((ids, index) => ({ index, ids })) })],
    z.object({ index: z.number().int() }),
  );
  return candidates[index] ?? candidates[Math.floor(Math.random() * candidates.length)];
}

// Look check ----------------------------------------------------------------

const lookCheckSchema = z.object({
  samePerson: z
    .boolean()
    .describe(
      "True only if the woman in the RESULT is the woman from the PERSON PHOTO: same face, hair colour and length, skin tone and build. " +
        "False if she looks like the person in a CLOTHES image, or like anyone else. Ignore clothes and background.",
    ),
  sameFace: z
    .boolean()
    .describe(
      "True only if her face in the RESULT is unchanged from the PERSON PHOTO: same expression and same eyes, gaze, eyebrows, nose, mouth, lips and jaw. " +
        "False if she now smiles or smiles more or less, opens or closes her mouth, shows or hides teeth, looks elsewhere, or her features were beautified or reshaped.",
    ),
  wearsNewClothes: z
    .boolean()
    .describe("True if she wears the clothes from the CLOTHES images (colour, pattern, shape), not the clothes she wears in the PERSON PHOTO."),
  reason: z.string().describe("Under 15 words."),
});

/**
 * Checks a fresh Look before she sees it. The known failures: the image model swaps roles and shows
 * the catalog model, puts her own clothes on someone else, or redraws her face (most often adding a smile).
 */
export async function checkLook(model: string, basePhoto: Image, look: Image, clothes: Image[]) {
  const result = await ask(
    model,
    "You check virtual try-on results before the user sees them. A good result shows the woman from the PERSON PHOTO, " +
      "unchanged (her face and expression included), wearing the clothes from the CLOTHES images. Compare carefully; be strict about the person and her face.",
    [
      "PERSON PHOTO: the user's own photo.",
      basePhoto,
      ...clothes.flatMap((image, i) => [`CLOTHES ${i + 1}: store image; any person in it is someone else.`, image]),
      "RESULT: the try-on to check.",
      look,
    ],
    lookCheckSchema,
  );
  return { ok: result.samePerson && result.sameFace && result.wearsNewClothes, ...result };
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
    [image, JSON.stringify(context)],
    catalogCheckSchema,
  );
}

// Store check and summary ---------------------------------------------------

export async function checkStore(model: string, store: { name: string; websiteText: string }) {
  return ask(
    model,
    "Decide whether this shop sells women's or unisex clothing (not only menswear, kidswear, surf hardware, tailoring or souvenirs).",
    [JSON.stringify(store)],
    z.object({ sellsWomenswear: z.boolean() }),
  );
}

export async function summarizeStore(model: string, store: { name: string; entries: string[]; websiteText?: string }) {
  return ask(
    model,
    "Write two short tags that describe this clothing store's style at a glance. Tag one is about shape or fabric, tag two about colour or mood. " +
      "Each tag is one to three words, sentence case, e.g. 'Relaxed linen' and 'Earthy tones'. If catalog entries are given, " +
      "also pick the index of the entry that best represents the store, preferring an outfit worn by a person.",
    [JSON.stringify(store)],
    z.object({ vibeTags: z.array(z.string()).length(2), representativeIndex: z.number().int().nullable() }),
  );
}
