"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { areaName, type LookView, type StoreView } from "@/lib/domain";
import { RefreshIcon, ShareIcon, TrashIcon } from "./icons";
import { PhotoFrame, Sweep } from "./photo-frame";
import { HeartButton } from "./store-list";

export type MirrorState =
  | { kind: "idle" }
  | { kind: "making"; store: StoreView }
  | { kind: "look"; store: StoreView; look: LookView }
  | { kind: "fogged"; store: StoreView }
  | { kind: "limit" };

/** The Look on top and the one it replaced (kept underneath so a cross-fade never shows the Base Photo). */
type Layers = { shown: LookView | null; under: LookView | null };

/**
 * The Mirror: the full-height figure that owns the screen. It resizes with the sheet,
 * shows a slow light sweep while a Look is made, and resolves the Look in place.
 * Tapping the left or right half of a Look steps to her older or newer Look, across every Store.
 * A Look only replaces the one on screen once its image has loaded; until then the current one
 * stays up under the sweep.
 */
export function Mirror({
  sheetY,
  basePhotoUrl,
  state,
  looks,
  favoriteIds,
  onToggleFavorite,
  onAnother,
  onStep,
  onShare,
  onDelete,
}: {
  sheetY: MotionValue<number>;
  basePhotoUrl: string | null;
  state: MirrorState;
  /** All her Looks, oldest first. */
  looks: LookView[];
  favoriteIds: Set<string>;
  onToggleFavorite: (store: StoreView) => void;
  onAnother: (store: StoreView) => void;
  onStep: (look: LookView) => void;
  onShare: (look: LookView) => void;
  onDelete: (look: LookView) => void;
}) {
  const height = useTransform(sheetY, (v) => v + 8);
  const fade = useTransform(sheetY, [60, 200], [0, 1]);
  const making = state.kind === "making";
  const look = state.kind === "look" ? state.look : null;
  const at = look ? looks.findIndex((l) => l.id === look.id) : -1;

  const [layers, setLayers] = useState<Layers>({ shown: null, under: null });
  // Back to the bare photo (idle, failed, limit): drop the Looks. While a new Look is made the current one stays up.
  if (!look && !making && layers.shown) setLayers({ shown: null, under: null });
  const loading = !!look && layers.shown?.id !== look.id;
  const busy = making || loading;

  useEffect(() => {
    if (!look) return;
    let live = true;
    const img = new window.Image();
    img.src = look.imageUrl;
    void img
      .decode()
      .catch(() => {})
      .then(() => live && setLayers((l) => (l.shown?.id === look.id ? l : { shown: look, under: l.shown })));
    return () => {
      live = false;
    };
  }, [look]);

  // Warm the neighbours so stepping left or right is near instant.
  useEffect(() => {
    if (at < 0) return;
    for (const n of [looks[at - 1], looks[at + 1]]) if (n) new window.Image().src = n.imageUrl;
  }, [at, looks]);

  // Without a Base Photo (deleted) her past Looks still show, framed on their own.
  const frameSrc = basePhotoUrl ?? (layers.shown ?? look)?.imageUrl;

  return (
    <motion.section
      aria-label="Mirror"
      style={{ height, opacity: fade }}
      className="absolute inset-x-0 top-16 flex flex-col items-center overflow-hidden px-6 pt-3 lg:static lg:h-full! lg:opacity-100! lg:px-12 lg:pb-10 lg:pt-6"
    >
      <div className="flex min-h-0 w-full flex-1 justify-center">
        {frameSrc ? (
          <PhotoFrame
            src={frameSrc}
            alt={basePhotoUrl ? "Your Base Photo" : ""}
            // The Base Photo flashes while a first Look is made; under a Look it hides while that Look flashes,
            // so the flash shows the paper card and never the Base Photo.
            imgClassName={`transition-[filter] duration-700 ${busy ? (layers.shown ? "invisible" : "animate-breathe saturate-[.8] brightness-[1.04]") : ""}`}
          >
            <span className={`absolute inset-0 transition-[filter] duration-700 ${busy ? "animate-breathe saturate-[.8] brightness-[1.04]" : ""}`}>
              {layers.under && (
                // eslint-disable-next-line @next/next/no-img-element -- signed URL, already decoded
                <img key={layers.under.id} src={layers.under.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
              )}
              {layers.shown && (
                <motion.img
                  key={layers.shown.id}
                  src={layers.shown.imageUrl}
                  alt={state.kind === "look" ? `You in a Look from ${state.store.name}` : ""}
                  // The first Look resolves out of a blur over the Base Photo; later ones cross-fade over the last.
                  initial={layers.under ? { opacity: 0 } : { opacity: 0, filter: "blur(14px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  transition={{ duration: layers.under ? 0.45 : 1.1, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 h-full w-full object-cover object-top"
                />
              )}
            </span>
            {busy && <Sweep />}
            {look && at >= 0 && looks.length > 1 && <StepZones count={looks.length} at={at} onStep={(n) => onStep(looks[n])} />}
          </PhotoFrame>
        ) : (
          <div className="relative h-full w-full">
            <Image src="/mirror-placeholder.webp" alt="" fill priority sizes="(max-width: 1024px) 60vw, 40vw" className="object-contain mix-blend-multiply" />
          </div>
        )}
      </div>

      <div className="w-full max-w-md shrink-0 py-3 lg:max-w-lg" aria-live="polite">
        <Caption
          state={state}
          hasPhoto={!!basePhotoUrl}
          favoriteIds={favoriteIds}
          onToggleFavorite={onToggleFavorite}
          onAnother={onAnother}
          onShare={onShare}
          onDelete={onDelete}
        />
      </div>
    </motion.section>
  );
}

/** The photo's left and right halves: her older and newer Look. */
function StepZones({ count, at, onStep }: { count: number; at: number; onStep: (n: number) => void }) {
  return (
    <>
      <button type="button" disabled={at === 0} onClick={() => onStep(at - 1)} aria-label="Older look" className="absolute inset-y-0 left-0 w-1/2 disabled:cursor-default" />
      <button type="button" disabled={at === count - 1} onClick={() => onStep(at + 1)} aria-label="Newer look" className="absolute inset-y-0 right-0 w-1/2 disabled:cursor-default" />
    </>
  );
}

/** The quiet round buttons beside a Look: delete, share, another style, and the heart. */
const ROUND = "grid size-11 shrink-0 place-items-center rounded-full bg-ink/[0.07] transition-colors hover:bg-ink/[0.12] active:bg-ink/[0.16] disabled:hover:bg-ink/[0.07]";

function Caption({
  state,
  hasPhoto,
  favoriteIds,
  onToggleFavorite,
  onAnother,
  onShare,
  onDelete,
}: {
  state: MirrorState;
  hasPhoto: boolean;
  favoriteIds: Set<string>;
  onToggleFavorite: (store: StoreView) => void;
  onAnother: (store: StoreView) => void;
  onShare: (look: LookView) => void;
  onDelete: (look: LookView) => void;
}) {
  // Delete takes two taps: the first arms it (for this Look, for four seconds), the second deletes.
  const [armed, setArmed] = useState<string | null>(null);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(null), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const heart = (store: StoreView) => (
    <HeartButton on={favoriteIds.has(store.id)} name={store.name} onClick={() => onToggleFavorite(store)} className={ROUND} />
  );
  // While a Look is made the refresh arrows turn and cannot be pressed: the Mirror's loader.
  const another = (store: StoreView, busy: boolean) => (
    <button
      type="button"
      onClick={() => onAnother(store)}
      disabled={busy}
      aria-label={busy ? `Making a look from ${store.name}` : `Try another style from ${store.name}`}
      className={ROUND}
    >
      <RefreshIcon size={22} className={busy ? "animate-spin [animation-duration:1.4s]" : ""} />
    </button>
  );
  if (state.kind === "limit") return <Line title="That’s thirty for today." note="The mirror clears at midnight, Bali time." />;
  if (state.kind === "fogged")
    return (
      <Line title="Failed, try again." note={state.store.name}>
        <TryButton label="Try again" onClick={() => onAnother(state.store)} />
      </Line>
    );
  if (state.kind === "making")
    return (
      <Line title={state.store.name} note="choosing something for you…">
        {another(state.store, true)}
        {heart(state.store)}
      </Line>
    );
  if (state.kind === "look") {
    const look = state.look;
    const confirming = armed === look.id;
    return (
      <Line title={state.store.name} note={confirming ? "tap to delete" : areaName(state.store.area)}>
        <button
          type="button"
          onClick={() => {
            if (!confirming) return setArmed(look.id);
            setArmed(null);
            onDelete(look);
          }}
          onBlur={() => setArmed(null)}
          aria-label={confirming ? "Tap again to delete this look" : `Delete your look from ${state.store.name}`}
          className={confirming ? "grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors" : ROUND}
        >
          <TrashIcon size={21} />
        </button>
        <button type="button" onClick={() => onShare(state.look)} aria-label={`Share or save your look from ${state.store.name}`} className={ROUND}>
          <ShareIcon size={21} />
        </button>
        {another(state.store, false)}
        {heart(state.store)}
      </Line>
    );
  }
  if (!hasPhoto)
    return (
      <div className="text-center">
        <h1 className="text-balance font-display text-[clamp(2.6rem,11.5vw,4.25rem)] leading-[0.95] tracking-[-0.03em]">
          Click the store to try on.
        </h1>
        <p className="mt-2 text-[13px] text-ink-soft">click the store to try on their style</p>
      </div>
    );
  return <p className="text-center text-[13px] text-ink-soft">Tap any store to try its style on.</p>;
}

/** Store name over its fact line; the actions sit on the fact line at the right thumb edge. */
function Line({ title, note, children }: { title: string; note: string; children?: React.ReactNode }) {
  return (
    <div>
      <p className="truncate-display font-display text-[30px] leading-none tracking-[-0.02em]">{title}</p>
      <div className={`mt-1 flex items-center gap-1.5 ${children ? "min-h-11" : ""}`}>
        <p className="min-w-0 flex-1 truncate text-[13px] text-ink-soft">{note}</p>
        {children}
      </div>
    </div>
  );
}

function TryButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 shrink-0 rounded-full bg-ink px-5 text-[14px] font-bold text-paper shadow-float transition-transform duration-200 ease-(--ease-out-expo) active:scale-[0.97]"
    >
      {label}
    </button>
  );
}
