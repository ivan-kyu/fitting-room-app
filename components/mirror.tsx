"use client";

import { AnimatePresence, motion, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { areaName, type LookView, type StoreView } from "@/lib/domain";
import { ShuffleIcon } from "./icons";
import { PhotoFrame, Sweep } from "./photo-frame";

const EASE = [0.16, 1, 0.3, 1] as const;

export type MirrorState =
  | { kind: "idle" }
  | { kind: "making"; store: StoreView }
  | { kind: "look"; store: StoreView; look: LookView }
  | { kind: "fogged"; store: StoreView }
  | { kind: "limit" };

/**
 * The Mirror: the full-height figure that owns the screen. It resizes with the sheet,
 * shows a slow light sweep while a Look is made, and resolves the Look in place.
 */
export function Mirror({
  sheetY,
  basePhotoUrl,
  state,
  onAnother,
  onOpenLook,
  onAddPhoto,
}: {
  sheetY: MotionValue<number>;
  basePhotoUrl: string | null;
  state: MirrorState;
  onAnother: (store: StoreView) => void;
  onOpenLook: (look: LookView) => void;
  onAddPhoto: () => void;
}) {
  const height = useTransform(sheetY, (v) => v + 8);
  const fade = useTransform(sheetY, [60, 200], [0, 1]);
  const making = state.kind === "making";
  const look = state.kind === "look" ? state.look : null;

  return (
    <motion.section
      aria-label="Mirror"
      style={{ height, opacity: fade }}
      className="absolute inset-x-0 top-16 flex flex-col items-center overflow-hidden px-6 pt-3 lg:static lg:h-full! lg:opacity-100! lg:px-12 lg:pb-10 lg:pt-6"
    >
      <div className="relative min-h-0 w-full flex-1">
        {basePhotoUrl ? (
          <>
            {/* Her own photo sits in a card (its background is unknown); a finished Look stands straight on the paper. */}
            <motion.div
              animate={{ opacity: look ? 0 : 1, scale: look ? 0.985 : 1 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="absolute inset-0"
            >
              <PhotoFrame
                src={basePhotoUrl}
                alt="Your Base Photo"
                imgClassName={`transition-[filter] duration-700 ${making ? "saturate-[.8] brightness-[1.04]" : ""}`}
              >
                {making && <Sweep />}
              </PhotoFrame>
            </motion.div>
            <AnimatePresence>
              {look && (
                <motion.button
                  key={look.id}
                  type="button"
                  onClick={() => onOpenLook(look)}
                  aria-label="Open this Look full screen"
                  initial={{ opacity: 0, filter: "blur(14px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease: EASE }}
                  className="absolute inset-0 mix-blend-multiply"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed URL */}
                  <img
                    src={look.imageUrl}
                    alt={`You in a Look from ${state.kind === "look" ? state.store.name : "this store"}`}
                    className="h-full w-full object-contain"
                  />
                </motion.button>
              )}
            </AnimatePresence>
          </>
        ) : (
          <Image src="/mirror-placeholder.webp" alt="" fill priority sizes="(max-width: 1024px) 60vw, 40vw" className="object-contain mix-blend-multiply" />
        )}
      </div>

      <div className="w-full max-w-md shrink-0 py-3 lg:max-w-lg" aria-live="polite">
        <Caption state={state} hasPhoto={!!basePhotoUrl} onAnother={onAnother} onAddPhoto={onAddPhoto} />
      </div>
    </motion.section>
  );
}

function Caption({
  state,
  hasPhoto,
  onAnother,
  onAddPhoto,
}: {
  state: MirrorState;
  hasPhoto: boolean;
  onAnother: (store: StoreView) => void;
  onAddPhoto: () => void;
}) {
  if (state.kind === "limit")
    return (
      <Line title="That’s thirty for today." note="The mirror clears at midnight, Bali time." />
    );
  if (state.kind === "fogged")
    return (
      <Line title="The mirror fogged up." note={state.store.name}>
        <AnotherButton label="Try again" onClick={() => onAnother(state.store)} />
      </Line>
    );
  if (state.kind === "making")
    return <Line title={state.store.name} note="choosing something for you…" />;
  if (state.kind === "look")
    return (
      <Line title={state.store.name} note={areaName(state.store.area)}>
        <AnotherButton label="Another look" onClick={() => onAnother(state.store)} />
      </Line>
    );
  if (!hasPhoto)
    return (
      <div className="text-center">
        <h1 className="text-balance font-display text-[clamp(2.6rem,11.5vw,4.25rem)] leading-[0.95] tracking-[-0.03em]">
          Find your kind of store.
        </h1>
        <button type="button" onClick={onAddPhoto} className="mt-2 text-[13px] text-ink-soft underline decoration-rule underline-offset-4 hover:text-ink">
          Add a full-length photo to try stores on
        </button>
      </div>
    );
  return <p className="text-center text-[13px] text-ink-soft">Tap the hanger on any store to try it on.</p>;
}

function Line({ title, note, children }: { title: string; note: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-[30px] leading-none tracking-[-0.02em]">{title}</p>
        <p className="mt-1.5 truncate text-[13px] text-ink-soft">{note}</p>
      </div>
      {children}
    </div>
  );
}

function AnotherButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-13 shrink-0 place-items-center rounded-full bg-ink text-paper shadow-float transition-transform duration-200 ease-(--ease-out-expo) active:scale-95"
    >
      <ShuffleIcon />
    </button>
  );
}
