"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { deleteLook } from "@/app/actions";
import { areaName, type CatalogEntry, type LookView, type StoreView } from "@/lib/domain";
import { createClient } from "@/lib/supabase/browser";
import { ArrowOutIcon, CloseIcon, ShareIcon, TrashIcon } from "./icons";
import { PhotoFrame } from "./photo-frame";

type Piece = Pick<CatalogEntry, "id" | "image_url" | "product_url" | "description">;

/** Full-screen Look: the image, its Store, the Outfit pieces it came from, and save, share or delete. */
export function LookViewer({ look, store, onClose, onDeleted }: { look: LookView; store?: StoreView; onClose: () => void; onDeleted: () => void }) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    void createClient()
      .from("catalog_entries")
      .select("id, image_url, product_url, description")
      .in("id", look.entryIds)
      .then(({ data }) => setPieces(data ?? []));
  }, [look.entryIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function share() {
    const blob = await (await fetch(look.imageUrl)).blob();
    const file = new File([blob], `fitting-room-${look.id.slice(0, 8)}.${blob.type.split("/")[1] ?? "png"}`, { type: blob.type });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], title: store?.name }).catch(() => {});
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
    a.click();
  }

  async function remove() {
    if (!confirming) return setConfirming(true);
    await deleteLook(look.id);
    onDeleted();
  }

  const date = new Date(look.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  // The Store's Google Maps page (saved by load:stores); its coordinates if that link is missing.
  const maps = store ? (store.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${store.lat}%2C${store.lng}`) : null;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Look from ${store?.name ?? "a store"}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 flex flex-col bg-paper lg:flex-row"
    >
      <div className="relative min-h-0 flex-1 p-4 lg:p-8">
        <PhotoFrame src={look.imageUrl} alt={`You in a Look from ${store?.name ?? "a store"}`} />
        <button type="button" onClick={onClose} aria-label="Close" className="absolute left-6 top-6 grid size-11 place-items-center rounded-full bg-paper-2/85 shadow-float backdrop-blur lg:left-10 lg:top-10">
          <CloseIcon />
        </button>
      </div>

      <div className="shrink-0 border-t border-rule bg-paper-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 lg:w-[380px] lg:border-l lg:border-t-0 lg:px-8 lg:pt-10">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 truncate-display font-display text-[32px] leading-none tracking-[-0.02em]">{store?.name ?? "A store"}</p>
          {store && (
            <a href={store.website} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 pt-1 text-[13px] underline underline-offset-4">
              Website <ArrowOutIcon size={16} />
            </a>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[13px] text-ink-soft">
            {store ? areaName(store.area) : ""} · {date}
          </p>
          {maps && (
            <a href={maps} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-[13px] underline underline-offset-4">
              Navigate to store <ArrowOutIcon size={16} />
            </a>
          )}
        </div>

        {pieces.length > 0 && (
          <ul className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Pieces in this Look">
            {pieces.map((p) => (
              <li key={p.id} className="w-20 shrink-0">
                <a href={p.product_url ?? store?.website} target="_blank" rel="noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element -- store imagery */}
                  <img src={p.image_url} alt={p.description} className="aspect-[3/4] w-full rounded-lg bg-paper object-cover" />
                  <span className="mt-1 line-clamp-2 block text-[11px] leading-tight text-ink-soft">{p.description}</span>
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={share} className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[14px] font-bold text-paper">
            <ShareIcon size={20} /> Save or share
          </button>
          <button
            type="button"
            onClick={remove}
            onBlur={() => setConfirming(false)}
            className="flex h-12 items-center justify-center gap-2 rounded-full border border-ink/30 text-[14px] hover:border-ink"
          >
            <TrashIcon size={20} /> {confirming ? "Tap to delete" : "Delete"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
