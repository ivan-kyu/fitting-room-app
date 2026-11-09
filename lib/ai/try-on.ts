// The Look maker: one small interface, one provider per file-sized block. See docs/adr/0003.
import { generateText } from "ai";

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

function lookPrompt(items: TryOnItem[]) {
  const refs = items
    .map((item, i) =>
      item.kind === "outfit_shot"
        ? `Image ${i + 2} shows a complete outfit worn by a model or mannequin (${item.description}). Use only the clothes; ignore that model's face, body and background.`
        : `Image ${i + 2} is a ${item.category} (${item.description}).`,
    )
    .join(" ");
  return [
    "Image 1 is a photo of a real woman. Dress her in the clothes from the other images.",
    refs,
    "Keep her face, hair, skin, body shape, proportions, height and pose exactly as in image 1.",
    "Never slim, smooth, retouch or reshape her body.",
    "Reproduce every garment's colour, fabric, pattern, length, fit and details faithfully, as it would really sit on her.",
    "Replace only the clothes she is wearing. Show her whole figure, head to feet, standing on a seamless pure white (#FFFFFF) studio backdrop with a faint soft shadow under her feet and empty space around her.",
    "Return one photorealistic full-length photo with the same aspect ratio as image 1.",
  ].join("\n");
}

const gatewayProvider: TryOnProvider = {
  id: "vercel-ai-gateway",
  supportsOutfitShots: true,
  async makeLook({ model, person, items, userId }) {
    const result = await generateText({
      model,
      providerOptions: { gateway: { user: userId } },
      messages: [
        {
          role: "user",
          content: [
            { type: "file", mediaType: "image", data: person },
            ...items.map((item) => ({ type: "file" as const, mediaType: "image", data: item.image })),
            { type: "text", text: lookPrompt(items) },
          ],
        },
      ],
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
