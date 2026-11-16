"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { areaName, distanceKm, isTryOnReady, type StoreView } from "@/lib/domain";
import { HeartIcon, PinIcon, SpinnerIcon } from "./icons";
import { Sweep } from "./photo-frame";

export type Coords = { lat: number; lng: number };
/** A Store's newest Look: still being made, or made and not opened yet. */
export type LookStatus = "making" | "ready";

export function StoreList({
  stores,
  favoriteIds,
  lookStoreIds,
  status,
  here,
  empty,
  onToggleFavorite,
  onOpen,
}: {
  stores: StoreView[];
  favoriteIds: Set<string>;
  /** Stores she already has a Look from. */
  lookStoreIds: Set<string>;
  status: Map<string, LookStatus>;
  here: Coords | null;
  empty: React.ReactNode;
  onToggleFavorite: (store: StoreView) => void;
  onOpen: (store: StoreView) => void;
}) {
  if (!stores.length) return <>{empty}</>;
  return (
    <ul>
      {stores.map((store) => (
        <StoreRow
          key={store.id}
          store={store}
          favorite={favoriteIds.has(store.id)}
          hasLook={lookStoreIds.has(store.id)}
          status={status.get(store.id)}
          km={here ? distanceKm(here, store) : null}
          onToggleFavorite={() => onToggleFavorite(store)}
          onOpen={() => onOpen(store)}
        />
      ))}
    </ul>
  );
}

/**
 * A Store row. On a Try-on Ready Store the whole row is one button (stretched over the row):
 * the first tap makes a Look, later taps show her newest Look from it. The heart sits above it.
 */
function StoreRow({
  store,
  favorite,
  hasLook,
  status,
  km,
  onToggleFavorite,
  onOpen,
}: {
  store: StoreView;
  favorite: boolean;
  hasLook: boolean;
  status: LookStatus | undefined;
  km: number | null;
  onToggleFavorite: () => void;
  onOpen: () => void;
}) {
  const ready = isTryOnReady(store);
  // Store photos are mostly portrait fashion shots: crop near the top so the model's face stays in the 3:2 frame.
  // 10% (not 0) skips some empty headroom on full-length shots without cutting heads on tightly framed ones.
  const thumb = store.thumbnail_url ? (
    <Image src={store.thumbnail_url} alt="" fill sizes="140px" className="object-cover object-[50%_10%]" />
  ) : (
    <span className="grid h-full place-items-center font-display text-[34px] text-ink-soft">{store.name.slice(0, 1)}</span>
  );
  const thumbClass = "relative block aspect-[3/2] overflow-hidden rounded-[10px] bg-paper";
  const making = status === "making";

  return (
    <li className="relative grid grid-cols-[minmax(88px,28%)_1fr_auto] items-start gap-x-3.5 gap-y-2.5 border-b border-rule py-3.5 last:border-b-0">
      {/* While her Look is made the whole row holds a soft tint with the Mirror's light sweep running through it. */}
      {making && (
        <motion.span
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="pointer-events-none absolute -inset-x-2 inset-y-1 overflow-hidden rounded-[14px] bg-ink/[0.06]"
        >
          <Sweep />
        </motion.span>
      )}
      {ready ? (
        <span className={thumbClass}>{thumb}</span>
      ) : (
        <a href={store.website} target="_blank" rel="noreferrer" aria-label={`${store.name} website`} className={`${thumbClass} opacity-55 grayscale-[.6]`}>
          {thumb}
        </a>
      )}

      <div className="min-w-0">
        <h3 className={`font-display text-[clamp(1.5rem,6.6vw,1.9rem)] leading-[1.02] tracking-[-0.02em] ${ready ? "" : "truncate-display text-ink-soft"}`}>
          {ready ? (
            <button
              type="button"
              onClick={onOpen}
              aria-label={hasLook ? `${store.name}: show your latest look` : `${store.name}: try a style`}
              className="block w-full truncate-display text-left after:absolute after:-inset-x-2 after:inset-y-1 after:rounded-[14px] after:transition-colors after:duration-200 hover:after:bg-ink/[0.04] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ink active:after:bg-ink/[0.07]"
            >
              {store.name}
            </button>
          ) : (
            store.name
          )}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-[14px]">
          <PinIcon size={15} className="shrink-0" />
          <span className="truncate">
            {areaName(store.area)}
            {km !== null && <span className="text-ink-soft"> · {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</span>}
          </span>
        </p>
        <p className={`mt-1 line-clamp-2 text-[12.5px] leading-snug ${making ? "text-ink" : "text-ink-soft"}`}>
          {making ? "Trying it on you…" : ready ? store.vibe_tags.join(" • ") : "no try-on yet"}
        </p>
      </div>

      {/* -mt-[13px]: the heart's outline (not its 44px tap box) starts level with the top of the store photo. */}
      <div className="relative z-10 -mt-[13px] flex flex-col items-center">
        <HeartButton on={favorite} name={store.name} onClick={onToggleFavorite} />
        {ready && <LookBadge status={status} name={store.name} />}
      </div>
    </li>
  );
}

/** Spinner while her Look is being made; a small ready dot once it is ready and not yet opened. */
function LookBadge({ status, name }: { status: LookStatus | undefined; name: string }) {
  if (status === "making")
    return (
      <span role="status" aria-label={`Making a look from ${name}`} className="grid size-8 place-items-center">
        <SpinnerIcon size={28} strokeWidth={2} className="animate-spin" />
      </span>
    );
  if (status === "ready") return <ReadyDot label={`Your look from ${name} is ready`} className="mt-1 size-2.5" />;
  return null;
}

/** The Ready Red dot: a finished Look she has not opened yet. It springs in; without a label it is decoration only. */
export function ReadyDot({ label, className }: { label?: string; className: string }) {
  return (
    <motion.span
      {...(label ? { role: "status", "aria-label": label } : { "aria-hidden": true })}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 520, damping: 16 }}
      className={`shrink-0 rounded-full bg-ready ${className}`}
    />
  );
}

export function HeartButton({ on, name, onClick, className }: { on: boolean; name: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from Favorites` : `Add ${name} to Favorites`}
      className={className ?? "grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/5"}
    >
      <motion.span key={String(on)} initial={on ? { scale: 0.6 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 14 }}>
        <HeartIcon filled={on} size={26} />
      </motion.span>
    </button>
  );
}
