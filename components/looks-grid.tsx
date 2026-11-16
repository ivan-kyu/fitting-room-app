"use client";

import { useState } from "react";
import type { LookView, StoreView } from "@/lib/domain";
import { Sweep } from "./photo-frame";
import { ReadyDot } from "./store-list";

export function LooksGrid({
  looks,
  stores,
  activeLookId,
  unseenIds,
  empty,
  onPick,
}: {
  looks: LookView[];
  stores: Map<string, StoreView>;
  activeLookId: string | null;
  /** Looks she has not opened yet: a ready dot before the Store name. */
  unseenIds: Set<string>;
  empty: React.ReactNode;
  onPick: (look: LookView) => void;
}) {
  if (!looks.length) return <>{empty}</>;

  // pt-1 leaves room for the active ring (2px + 2px offset); the sheet's scroll box would clip it on the first row.
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 pt-1">
      {looks.map((look) => (
        <li key={look.id}>
          <LookTile
            look={look}
            storeName={stores.get(look.storeId)?.name ?? "A store"}
            active={activeLookId === look.id}
            unseen={unseenIds.has(look.id)}
            onPick={() => onPick(look)}
          />
        </li>
      ))}
    </ul>
  );
}

function LookTile({ look, storeName, active, unseen, onPick }: { look: LookView; storeName: string; active: boolean; unseen: boolean; onPick: () => void }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  return (
    <button type="button" onClick={onPick} aria-label={`${unseen ? "New look" : "Look"} from ${storeName}`} className="block w-full text-left">
      <span
        className={`relative block aspect-[3/4] overflow-hidden rounded-[10px] ring-offset-2 ring-offset-paper-2 bg-paper ${active ? "ring-2 ring-ink" : ""}`}
      >
        {state === "failed" ? (
          <span className="grid h-full place-items-center px-2 text-center font-display text-[18px] leading-tight text-ink-soft">{storeName}</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
          <img
            src={look.imageUrl}
            alt=""
            loading="lazy"
            onLoad={() => setState("ready")}
            onError={() => setState("failed")}
            className="h-full w-full object-cover object-top"
          />
        )}
        {state === "loading" && <Sweep />}
      </span>
      <span className="mt-1.5 flex items-center gap-1.5">
        {unseen && <ReadyDot className="size-2" />}
        <span className="min-w-0 truncate-display font-display text-[17px] leading-tight">{storeName}</span>
      </span>
    </button>
  );
}
