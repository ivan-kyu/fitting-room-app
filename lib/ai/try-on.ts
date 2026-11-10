// The Look maker: one small interface, one provider per file-sized block. See docs/adr/0003.
import { generateText } from "ai";
import { LOOK_BACKDROP } from "../domain";

export type TryOnItem = { image: Uint8Array; kind: "garment" | "outfit_shot"; category: string | null; description: string };
export type TryOnRequest = { model: string; person: Uint8Array; items: TryOnItem[]; userId: string };
export type TryOnResult = { image: Uint8Array; mediaType: string; costUsd: number | null };

/** The model answered without an image (a refusal or a safety block). */
export class RefusedError extends Error {}

export interface TryOnProvider {
  id: string;
  /** False for engines that only take single garments; the Stylist then skips Outfit Shots. */
  supportsOutfitShots: boolean;
  makeLook(req: TryOnRequest): Promise<TryOnResult>;
}

/**
 * The Look prompt, as interleaved parts: a role label right before each image, then the task.
 * Catalog photos often show another woman in a studio shot much like the Base Photo, so numbering
 * the images alone let the model swap roles (her clothes on the catalog model). Labels fix the direction.
 */
function lookContent(person: Uint8Array, items: TryOnItem[]) {
  const image = (data: Uint8Array) => ({ type: "file" as const, mediaType: "image", data });
  const text = (value: string) => ({ type: "text" as const, text: value });
  return [
    text("PERSON PHOTO (first image): the real woman to dress. This photo is the one to edit; she must appear in the result."),
    image(person),
    ...items.flatMap((item, i) => [
      text(
        `CLOTHES ${i + 1}: ${item.kind === "outfit_shot" ? "a complete outfit" : `a ${item.category}`} (${item.description}). ` +
          "Take only the clothes from this image. Any person or mannequin in it is someone else: never use their face, hair, skin, body, pose or background.",
      ),
      image(item.image),
    ]),
    text(
      [
        "Edit the PERSON PHOTO: take the clothes from the CLOTHES image" + (items.length > 1 ? "s" : "") + " and let the woman from the PERSON PHOTO wear them, replacing what she is wearing now.",
        "The result shows the woman from the PERSON PHOTO, not anyone from the CLOTHES images: keep her face, hair, skin, body shape, proportions, height, pose and framing exactly as in the PERSON PHOTO.",
        `Replace the background entirely with a flat, seamless studio backdrop in very light warm off-white, hex ${LOOK_BACKDROP}: almost white with a faint blush tint, as light as a white wall in daylight, never beige, tan or peach. ` +
          "Even, bright light; only a soft shadow at her feet. No room, props or other people.",
        "Her current clothes must not appear in the result, on her or on anyone else.",
        "Never slim, smooth, retouch or reshape her body.",
        "Reproduce every garment's colour, fabric, pattern, length, fit and details faithfully, as it would really sit on her.",
        "Return one photorealistic full-length photo with the same aspect ratio as the PERSON PHOTO.",
      ].join("\n"),
    ),
  ];
}

const gatewayProvider: TryOnProvider = {
  id: "vercel-ai-gateway",
  supportsOutfitShots: true,
  async makeLook({ model, person, items, userId }) {
    const result = await generateText({
      model,
      providerOptions: { gateway: { user: userId } },
      messages: [{ role: "user", content: lookContent(person, items) }],
      abortSignal: AbortSignal.timeout(120_000),
    });
    const file = result.files.find((f) => f.mediaType.startsWith("image/"));
    if (!file) throw new RefusedError(result.text?.slice(0, 200) || "No image returned");
    return {
      image: file.uint8Array,
      mediaType: file.mediaType,
      costUsd: Number(result.providerMetadata?.gateway?.cost) || null,
    };
  },
};

/** The one place that maps a model id to its provider. Add fal.ai, Google Cloud or Genlook here when testing them. */
export function providerFor(model: string): TryOnProvider {
  void model;
  return gatewayProvider;
}
