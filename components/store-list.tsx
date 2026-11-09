"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { areaName, distanceKm, isTryOnReady, type StoreView } from "@/lib/domain";
import { HeartIcon, PinIcon, ShuffleIcon } from "./icons";

export type Coords = { lat: number; lng: number };

export function StoreList({
  stores,
  favoriteIds,
  here,
  busyStoreId,
  empty,
  onToggleFavorite,
  onTry,
}: {
  stores: StoreView[];
  favoriteIds: Set<string>;
  here: Coords | null;
  busyStoreId: string | null;
  empty: React.ReactNode;
  onToggleFavorite: (store: StoreView) => void;
  onTry: (store: StoreView) => void;
}) {
  if (!stores.length) return <>{empty}</>;
  return (
    <ul>
      {stores.map((store) => (
        <StoreRow
          key={store.id}
          store={store}
          favorite={favoriteIds.has(store.id)}
          km={here ? distanceKm(here, store) : null}
          busy={busyStoreId === store.id}
          disabled={!!busyStoreId}
          onToggleFavorite={() => onToggleFavorite(store)}
          onTry={() => onTry(store)}
        />
      ))}
    </ul>
  );
}

function StoreRow({
  store,
  favorite,
  km,
  busy,
  disabled,
  onToggleFavorite,
  onTry,
}: {
  store: StoreView;
  favorite: boolean;
  km: number | null;
  busy: boolean;
  disabled: boolean;
  onToggleFavorite: () => void;
  onTry: () => void;
}) {
  const ready = isTryOnReady(store);
  return (
    <li className="grid grid-cols-[minmax(88px,28%)_1fr_auto] items-center gap-x-3.5 border-b border-rule py-3.5 last:border-b-0">
      <a
        href={store.website}
        target="_blank"
        rel="noreferrer"
        className={`relative block aspect-[3/2] overflow-hidden rounded-[10px] bg-paper ${ready ? "" : "opacity-55 grayscale-[.6]"}`}
      >
        {store.thumbnail_url ? (
          <Image src={store.thumbnail_url} alt={`${store.name}`} fill sizes="140px" className="object-cover" />
        ) : (
          <span className="grid h-full place-items-center font-display text-[34px] text-ink-soft">{store.name.slice(0, 1)}</span>
        )}
      </a>

      <div className="min-w-0">
        <h3 className={`truncate font-display text-[clamp(1.5rem,6.6vw,1.9rem)] leading-[1.02] tracking-[-0.02em] ${ready ? "" : "text-ink-soft"}`}>
          {store.name}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-[14px]">
          <PinIcon size={15} className="shrink-0" />
          <span className="truncate">
            {areaName(store.area)}
            {km !== null && <span className="text-ink-soft"> · {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</span>}
          </span>
        </p>
        <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-ink-soft">
          {ready ? store.vibe_tags.join(" • ") : "no try-on yet"}
        </p>
      </div>

      <div className="flex flex-col items-center gap-1">
        <HeartButton on={favorite} name={store.name} onClick={onToggleFavorite} />
        {ready && (
          <button
            type="button"
            onClick={onTry}
            disabled={disabled}
            aria-label={`Try on a look from ${store.name}`}
            className="grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/5 disabled:opacity-40"
          >
            <motion.span animate={busy ? { rotate: 360 } : { rotate: 0 }} transition={busy ? { repeat: Infinity, duration: 1.6, ease: "linear" } : { duration: 0 }}>
              <ShuffleIcon />
            </motion.span>
          </button>
        )}
      </div>
    </li>
  );
}

function HeartButton({ on, name, onClick }: { on: boolean; name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from Favorites` : `Add ${name} to Favorites`}
      className="grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/5"
    >
      <motion.span key={String(on)} initial={on ? { scale: 0.6 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 14 }}>
        <HeartIcon filled={on} size={26} />
      </motion.span>
    </button>
  );
}
