"use client";

import { useState } from "react";
import type { LookView, StoreView } from "@/lib/domain";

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
      <ul className="grid grid-cols-3 gap-2">
        {shown.map((look) => (
          <li key={look.id}>
            <button
              type="button"
              onClick={() => onPick(look)}
              aria-label={`Look from ${stores.get(look.storeId)?.name ?? "a store"}`}
              className={`block aspect-[3/4] w-full overflow-hidden rounded-[10px] bg-paper ring-offset-2 ring-offset-paper-2 ${activeLookId === look.id ? "ring-2 ring-ink" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
              <img src={look.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
