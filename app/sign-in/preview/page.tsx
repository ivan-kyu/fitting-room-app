// TEMPORARY local preview with mock data (no auth). Delete before committing.
import { FittingRoom } from "@/components/fitting-room";
import type { LookView, StoreView } from "@/lib/domain";

const store = (id: string, name: string, area: string, thumb: string): StoreView => ({
  id, name, area, lat: -8.65, lng: 115.13, website: "https://example.com", maps_url: null, thumbnail_url: thumb, vibe_tags: ["Relaxed linen"], entryCount: 12,
});
const stores = [store("s1", "906 The Label Canggu", "canggu", "/try-on-loop/1-halter.webp"), store("s3", "Island Thread", "pererenan", "/try-on-loop/3-ochre-indonesian.webp")];
const look = (id: string, storeId: string, img: string): LookView => ({ id, storeId, entryIds: [], createdAt: "2026-11-13T08:00:00.000Z", model: "mock", imageUrl: img });
const looks = [look("l3", "s3", "/try-on-loop/3-ochre-indonesian.webp"), look("l1", "s1", "/try-on-loop/1-halter.webp")];

export default function Preview() {
  return <FittingRoom me={{ id: "u", email: "shopper@example.com", isAdmin: true, basePhotoUrl: "/mirror-placeholder.webp", modelSettings: {} }} stores={stores} favoriteIds={[]} looks={looks} />;
}
