"use client";

import { AnimatePresence, motion, MotionConfig, useMotionValue } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toggleFavorite } from "@/app/actions";
import { AREAS, isTryOnReady, type LookView, type StoreView } from "@/lib/domain";
import { AccountMenu, type Me } from "./account-menu";
import { BasePhotoFlow } from "./base-photo-flow";
import { CameraIcon, ChevronDownIcon, PinIcon } from "./icons";
import { LookViewer } from "./look-viewer";
import { LooksGrid } from "./looks-grid";
import { Mirror, type MirrorState } from "./mirror";
import { Sheet, type Snap } from "./sheet";
import { StoreList, type Coords, type LookStatus } from "./store-list";

type Tab = "stores" | "favorites" | "looks";
/** A short note under the header; tapping one that carries a Look shows it in the Mirror. */
type Toast = { id: number; text: string; store?: StoreView; look?: LookView };
const AREA_ORDER = AREAS.map((a) => a.id as string);

const toggled = (set: Set<string>, id: string, on: boolean) => {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
};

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
  /** Set once she adds, replaces or deletes her photo here; undefined means the one the page loaded with. */
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const basePhotoUrl = photo === undefined ? me.basePhotoUrl : photo;
  /** Stores with a Look being made right now (several can run at once). */
  const [making, setMaking] = useState<Set<string>>(() => new Set());
  /** Stores with a finished Look she has not opened yet: the blue dot. */
  const [unseen, setUnseen] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  /** Her newest Look per Store (looks are newest first). */
  const latestLook = useMemo(() => {
    const latest = new Map<string, LookView>();
    for (const look of looks) if (!latest.has(look.storeId)) latest.set(look.storeId, look);
    return latest;
  }, [looks]);
  const lookStoreIds = useMemo(() => new Set(latestLook.keys()), [latestLook]);
  const status = useMemo(() => {
    const map = new Map<string, LookStatus>();
    unseen.forEach((id) => map.set(id, "ready"));
    making.forEach((id) => map.set(id, "making"));
    return map;
  }, [unseen, making]);

  const storeById = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);
  const sorted = useMemo(() => {
    const inArea = stores.filter((s) => area === "all" || s.area === area);
    const rank = (s: StoreView) => (here ? Math.hypot(s.lat - here.lat, s.lng - here.lng) : AREA_ORDER.indexOf(s.area));
    return inArea.sort(
      (a, b) => Number(isTryOnReady(b)) - Number(isTryOnReady(a)) || rank(a) - rank(b) || a.name.localeCompare(b.name),
    );
  }, [stores, area, here]);

  const showMirror = () => setSnap((s) => (s === "full" ? "half" : s));

  /** Show a Look in the Mirror; opening it clears its Store's blue dot. */
  function showLook(store: StoreView, look: LookView) {
    setMirror({ kind: "look", store, look });
    setUnseen((s) => toggled(s, store.id, false));
    showMirror();
  }

  /** Make a new Look from a Store. It runs in the background: the row spins, then shows a blue dot and a toast. */
  async function tryOn(store: StoreView, photoUrl = basePhotoUrl) {
    if (!photoUrl) return setPhotoFlow({ thenTry: store });
    setMirror({ kind: "making", store });
    showMirror();
    if (making.has(store.id)) return;
    setMaking((s) => toggled(s, store.id, true));
    setUnseen((s) => toggled(s, store.id, false));
    // The Mirror only follows the result if she is still watching this Store.
    const watching = (m: MirrorState) => m.kind === "making" && m.store.id === store.id;
    const fogged = () => {
      setMirror((m) => (watching(m) ? { kind: "fogged", store } : m));
      setToast({ id: Date.now(), text: `The mirror fogged up at ${store.name}.` });
    };
    try {
      const res = await fetch("/api/looks", { method: "POST", body: JSON.stringify({ storeId: store.id }) });
      const body = (await res.json()) as { look?: LookView; error?: string };
      const look = body.look;
      if (look) {
        setLooks((l) => [look, ...l]);
        setUnseen((s) => toggled(s, store.id, true));
        setMirror((m) => (watching(m) ? { kind: "look", store, look } : m));
        setToast({ id: Date.now(), text: `Your ${store.name} look is ready.`, store, look });
      } else if (body.error === "limit") {
        setMirror((m) => (watching(m) ? { kind: "limit" } : m));
        setToast({ id: Date.now(), text: "That’s thirty for today." });
      } else if (body.error === "no_photo") {
        setMirror({ kind: "idle" });
        setPhotoFlow({ thenTry: store });
      } else fogged();
    } catch {
      fogged();
    } finally {
      setMaking((s) => toggled(s, store.id, false));
    }
  }

  /** Tapping a Store row: her newest Look from it, or a first Look if she has none yet. */
  function openStore(store: StoreView) {
    const latest = latestLook.get(store.id);
    if (latest) return showLook(store, latest);
    void tryOn(store);
  }

  function heart(store: StoreView) {
    const on = !favorites.has(store.id);
    setFavorites((f) => toggled(f, store.id, on));
    toggleFavorite(store.id, on).catch(() => setFavorites((f) => toggled(f, store.id, !on)));
  }

  function locate() {
    navigator.geolocation?.getCurrentPosition((p) => setHere({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {}, {
      maximumAge: 600_000,
    });
  }

  const listProps = {
    favoriteIds: favorites,
    lookStoreIds,
    status,
    here,
    onToggleFavorite: heart,
    onOpen: openStore,
    onTry: (s: StoreView) => void tryOn(s),
  };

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
          favoriteIds={favorites}
          onToggleFavorite={heart}
          onAnother={(store) => void tryOn(store)}
          onOpenLook={setViewing}
          onAddPhoto={() => setPhotoFlow({})}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="pointer-events-none fixed inset-x-0 top-[76px] z-30 flex justify-center px-4"
            >
              <button
                type="button"
                onClick={() => {
                  if (toast.store && toast.look) showLook(toast.store, toast.look);
                  setToast(null);
                }}
                className="pointer-events-auto flex min-h-11 max-w-full items-center gap-2.5 rounded-full bg-ink px-5 text-[13px] text-paper shadow-float"
              >
                {toast.look && <span aria-hidden className="size-2 shrink-0 rounded-full bg-ready" />}
                <span className="truncate">{toast.text}</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="sr-only" aria-live="polite">
          {toast?.text}
        </p>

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
                if (store) showLook(store, look);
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
              current={basePhotoUrl}
              onClose={() => setPhotoFlow(null)}
              onDeleted={() => {
                setPhoto(null);
                setPhotoFlow(null);
                setMirror({ kind: "idle" });
                router.refresh();
              }}
              onAccepted={(preview) => {
                const next = photoFlow.thenTry;
                setPhoto(preview);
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
    ["looks", looks ? `Past Looks ${looks}` : "Past Looks"],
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
