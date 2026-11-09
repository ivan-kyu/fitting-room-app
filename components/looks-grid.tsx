"use client";

import { useState } from "react";
import type { LookView, StoreView } from "@/lib/domain";
import { Sweep } from "./photo-frame";

export function LooksGrid({
  looks,
  stores,
  activeLookId,
  empty,
  onPick,
}: {
  looks: LookView[];
  stores: Map<string, StoreView>;
  activeLookId: string | null;
  empty: React.ReactNode;
  onPick: (look: LookView) => void;
}) {
  const [storeFilter, setStoreFilter] = useState<string | null>(null);
  if (!looks.length) return <>{empty}</>;

  const storeIds = [...new Set(looks.map((l) => l.storeId))];
  const shown = storeFilter ? looks.filter((l) => l.storeId === storeFilter) : looks;

  return (
    <div>
      {storeIds.length > 1 && (
        <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 lg:-mx-6 lg:px-6" role="group" aria-label="Filter by store">
          {[null, ...storeIds].map((id) => (
            <button
              key={id ?? "all"}
              type="button"
              aria-pressed={storeFilter === id}
              onClick={() => setStoreFilter(id)}
              className="shrink-0 rounded-full border border-rule px-3.5 py-1.5 text-[12.5px] transition-colors aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {id ? (stores.get(id)?.name ?? "Store") : "All"}
            </button>
          ))}
        </div>
      )}
      <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
        {shown.map((look) => (
          <li key={look.id}>
            <LookTile look={look} storeName={stores.get(look.storeId)?.name ?? "A store"} active={activeLookId === look.id} onPick={() => onPick(look)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function LookTile({ look, storeName, active, onPick }: { look: LookView; storeName: string; active: boolean; onPick: () => void }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const date = new Date(look.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <button type="button" onClick={onPick} aria-label={`Look from ${storeName}, ${date}`} className="block w-full text-left">
      <span
        className={`relative block aspect-[3/4] overflow-hidden rounded-[10px] ring-offset-2 ring-offset-paper-2 ${state === "ready" ? "bg-paper-2" : "bg-paper"} ${active ? "ring-2 ring-ink" : ""}`}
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
            className="h-full w-full object-cover object-top mix-blend-multiply"
          />
        )}
        {state === "loading" && <Sweep />}
      </span>
      <span className="mt-1.5 block truncate font-display text-[17px] leading-tight">{storeName}</span>
      <span className="block text-[11.5px] text-ink-soft">{date}</span>
    </button>
  );
}
