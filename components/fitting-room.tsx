"use client";

import { AnimatePresence, motion, MotionConfig, useMotionValue } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toggleFavorite } from "@/app/actions";
import { AREAS, isTryOnReady, type LookView, type StoreView } from "@/lib/domain";
import { AccountMenu, type Me } from "./account-menu";
import { BasePhotoFlow } from "./base-photo-flow";
import { CameraIcon, ChevronDownIcon, PinIcon } from "./icons";
import { LookViewer } from "./look-viewer";
import { LooksGrid } from "./looks-grid";
import { Mirror, type MirrorState } from "./mirror";
import { Sheet, type Snap } from "./sheet";
import { StoreList, type Coords } from "./store-list";

type Tab = "stores" | "favorites" | "looks";
const AREA_ORDER = AREAS.map((a) => a.id as string);

export function FittingRoom({ me, stores, favoriteIds, looks: initialLooks }: { me: Me; stores: StoreView[]; favoriteIds: string[]; looks: LookView[] }) {
  const router = useRouter();
  const sheetY = useMotionValue(10_000);
  const [snap, setSnap] = useState<Snap>("half");
  const [tab, setTab] = useState<Tab>("stores");
  const [area, setArea] = useState<string>("all");
  const [favorites, setFavorites] = useState(() => new Set(favoriteIds));
  const [looks, setLooks] = useState(initialLooks);
  const [mirror, setMirror] = useState<MirrorState>({ kind: "idle" });
  const [here, setHere] = useState<Coords | null>(null);
  const [photoFlow, setPhotoFlow] = useState<{ thenTry?: StoreView } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewing, setViewing] = useState<LookView | null>(null);
  const [freshPhoto, setFreshPhoto] = useState<string | null>(null);
  const basePhotoUrl = freshPhoto ?? me.basePhotoUrl;

  const storeById = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);
  const sorted = useMemo(() => {
    const inArea = stores.filter((s) => area === "all" || s.area === area);
    const rank = (s: StoreView) => (here ? Math.hypot(s.lat - here.lat, s.lng - here.lng) : AREA_ORDER.indexOf(s.area));
    return inArea.sort(
      (a, b) => Number(isTryOnReady(b)) - Number(isTryOnReady(a)) || rank(a) - rank(b) || a.name.localeCompare(b.name),
    );
  }, [stores, area, here]);

  async function tryOn(store: StoreView, photo = basePhotoUrl) {
    if (!photo) return setPhotoFlow({ thenTry: store });
    setMirror({ kind: "making", store });
    setSnap("peek");
    try {
      const res = await fetch("/api/looks", { method: "POST", body: JSON.stringify({ storeId: store.id }) });
      const body = (await res.json()) as { look?: LookView; error?: string };
      if (body.look) {
        setLooks((l) => [body.look!, ...l]);
        setMirror({ kind: "look", store, look: body.look });
      } else if (body.error === "limit") setMirror({ kind: "limit" });
      else if (body.error === "no_photo") setPhotoFlow({ thenTry: store });
      else setMirror({ kind: "fogged", store });
    } catch {
      setMirror({ kind: "fogged", store });
    }
  }

  function heart(store: StoreView) {
    const on = !favorites.has(store.id);
    setFavorites((f) => {
      const next = new Set(f);
      if (on) next.add(store.id);
      else next.delete(store.id);
      return next;
    });
    toggleFavorite(store.id, on).catch(() => setFavorites(new Set(favorites)));
  }

  function locate() {
    navigator.geolocation?.getCurrentPosition((p) => setHere({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {}, {
      maximumAge: 600_000,
    });
  }

  const busyStoreId = mirror.kind === "making" ? mirror.store.id : null;
  const listProps = { favoriteIds: favorites, here, busyStoreId, onToggleFavorite: heart, onTry: (s: StoreView) => tryOn(s) };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-dvh overflow-hidden lg:grid lg:grid-cols-[1fr_min(460px,40vw)] lg:grid-rows-[auto_minmax(0,1fr)]">
        <header className="relative z-20 flex h-16 items-center gap-3 px-4 lg:col-span-2 lg:px-8">
          <p className="font-display text-[clamp(1.6rem,7.4vw,2rem)] leading-none tracking-[-0.03em]">the fitting room</p>
          <span className="h-6 w-px bg-ink/60" aria-hidden />
          <label className="relative flex items-center gap-1 text-[14px]">
            <PinIcon size={15} />
            <span>{area === "all" ? "Bali" : AREAS.find((a) => a.id === area)?.name}</span>
            <ChevronDownIcon size={16} className="text-ink-soft" />
            <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Area" className="absolute inset-0 cursor-pointer opacity-0">
              <option value="all">All of Bali</option>
              {AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Your photo and account"
            className="ml-auto grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-ink/40 bg-paper-2"
          >
            {basePhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed URL
              <img src={basePhotoUrl} alt="" className="h-full w-full object-cover object-top" />
            ) : (
              <CameraIcon size={20} />
            )}
          </button>
          <span className="absolute inset-x-4 bottom-0 h-px bg-ink/70 lg:inset-x-8" aria-hidden />
          <AnimatePresence>
            {menuOpen && (
              <AccountMenu
                me={{ ...me, basePhotoUrl }}
                onClose={() => setMenuOpen(false)}
                onRetake={() => {
                  setMenuOpen(false);
                  setPhotoFlow({});
                }}
              />
            )}
          </AnimatePresence>
        </header>

        <Mirror
          sheetY={sheetY}
          basePhotoUrl={basePhotoUrl}
          state={mirror}
          onAnother={(store) => tryOn(store)}
          onOpenLook={setViewing}
          onAddPhoto={() => setPhotoFlow({})}
        />

        <Sheet y={sheetY} snap={snap} onSnap={setSnap} top={<Tabs tab={tab} onTab={setTab} favorites={favorites.size} looks={looks.length} />}>
          {tab === "stores" && (
            <>
              {!here && sorted.length > 1 && (
                <button type="button" onClick={locate} className="mb-1 flex items-center gap-1.5 text-[12.5px] text-ink-soft underline decoration-rule underline-offset-4">
                  <PinIcon size={14} /> Sort by distance from me
                </button>
              )}
              <StoreList
                {...listProps}
                stores={sorted}
                empty={
                  <Empty
                    title={area === "all" ? "The racks are still empty." : "No stores here yet."}
                    note={
                      area !== "all"
                        ? "Try another area from the pin at the top."
                        : me.isAdmin
                          ? "Run npm run load:stores to find the boutiques in Canggu, Pererenan and Seseh."
                          : "The owners are still stocking the fitting room. Check back soon."
                    }
                  />
                }
              />
            </>
          )}
          {tab === "favorites" && (
            <StoreList
              {...listProps}
              stores={sorted.filter((s) => favorites.has(s.id))}
              empty={<Empty title="Nothing saved yet." note="Tap the heart on any store to keep it here." />}
            />
          )}
          {tab === "looks" && (
            <LooksGrid
              looks={looks}
              stores={storeById}
              activeLookId={mirror.kind === "look" ? mirror.look.id : null}
              onPick={(look) => {
                const store = storeById.get(look.storeId);
                if (store) setMirror({ kind: "look", store, look });
                setSnap("peek");
              }}
              empty={<Empty title="No looks yet." note="Every look you try is kept here, with the store it came from." />}
            />
          )}
        </Sheet>

        <AnimatePresence>
          {photoFlow && (
            <BasePhotoFlow
              userId={me.id}
              onClose={() => setPhotoFlow(null)}
              onAccepted={(preview) => {
                const next = photoFlow.thenTry;
                setFreshPhoto(preview);
                setPhotoFlow(null);
                setMirror({ kind: "idle" });
                router.refresh();
                if (next) void tryOn(next, preview);
              }}
            />
          )}
          {viewing && (
            <LookViewer
              look={viewing}
              store={storeById.get(viewing.storeId)}
              onClose={() => setViewing(null)}
              onDeleted={() => {
                setLooks((l) => l.filter((x) => x.id !== viewing.id));
                if (mirror.kind === "look" && mirror.look.id === viewing.id) setMirror({ kind: "idle" });
                setViewing(null);
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

function Tabs({ tab, onTab, favorites, looks }: { tab: Tab; onTab: (t: Tab) => void; favorites: number; looks: number }) {
  const items: [Tab, string][] = [
    ["stores", "Stores"],
    ["favorites", favorites ? `Favorites ${favorites}` : "Favorites"],
    ["looks", looks ? `Looks ${looks}` : "Looks"],
  ];
  return (
    <div role="tablist" aria-label="Lists" className="grid grid-cols-3 rounded-full bg-ink/[0.06] p-1">
      {items.map(([id, label]) => (
        <button
          key={id}
          role="tab"
          aria-selected={tab === id}
          type="button"
          onClick={() => onTab(id)}
          className="relative h-9 rounded-full text-[13px] transition-colors aria-selected:font-bold"
        >
          {tab === id && (
            <motion.span layoutId="tab" transition={{ type: "spring", stiffness: 480, damping: 34 }} className="absolute inset-0 rounded-full bg-paper shadow-[0_1px_3px_rgb(51_25_15/0.14)]" />
          )}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

function Empty({ title, note }: { title: string; note: string }) {
  return (
    <div className="py-8 text-center">
      <p className="font-display text-[28px] leading-tight">{title}</p>
      <p className="mx-auto mt-2 max-w-[34ch] text-[13px] leading-snug text-ink-soft">{note}</p>
    </div>
  );
}
