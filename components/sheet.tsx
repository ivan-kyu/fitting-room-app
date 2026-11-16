"use client";

import { animate, motion, useDragControls, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";

export type Snap = "peek" | "half" | "full";
export const HEADER_H = 64;
const GAP = 8;
const PEEK = 112;
export const SPRING = { type: "spring", stiffness: 380, damping: 28, mass: 1 } as const;

/** Sheet offsets (translateY from fully open) for the current viewport. */
export function useSnapPoints() {
  const [h, setH] = useState(844);
  useEffect(() => {
    const read = () => setH(window.innerHeight);
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  const sheetH = h - HEADER_H - GAP;
  return { full: 0, half: Math.max(0, Math.round(h * 0.6) - HEADER_H - GAP), peek: Math.max(0, sheetH - PEEK) } satisfies Record<Snap, number>;
}

export const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

/**
 * iOS-style sheet: translucent paper, real shadow, spring snapping between peek, half and full.
 * Dragged by its top bar; the list scrolls on its own. On desktop it is a static right-hand panel.
 */
export function Sheet({
  y,
  snap,
  onSnap,
  top,
  children,
}: {
  y: MotionValue<number>;
  snap: Snap;
  onSnap: (s: Snap) => void;
  top: ReactNode;
  children: ReactNode;
}) {
  const points = useSnapPoints();
  const controls = useDragControls();
  const listPad = useTransform(y, (v) => v + 24);

  useEffect(() => {
    if (isDesktop()) return void y.set(0);
    const a = animate(y, points[snap], SPRING);
    return () => a.stop();
  }, [snap, points, y]);

  const settle = useCallback(
    (velocity: number) => {
      const projected = y.get() + velocity * 0.18;
      const nearest = (Object.keys(points) as Snap[]).reduce((a, b) => (Math.abs(points[a] - projected) < Math.abs(points[b] - projected) ? a : b));
      if (nearest === snap) animate(y, points[snap], { ...SPRING, velocity });
      else onSnap(nearest);
    },
    [points, snap, onSnap, y],
  );

  return (
    <motion.section
      aria-label="Stores, Favorites and Past Looks"
      style={{ y }}
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: points.full, bottom: points.peek }}
      dragElastic={0.06}
      dragMomentum={false}
      onDragEnd={(_, info) => settle(info.velocity.y)}
      className="absolute inset-x-0 bottom-0 top-[72px] z-10 flex flex-col rounded-t-[28px] bg-paper-2/80 shadow-sheet backdrop-blur-xl backdrop-saturate-150 lg:static lg:top-auto lg:h-full lg:transform-none! lg:rounded-none lg:border-l lg:border-rule lg:bg-paper-2/70 lg:shadow-none"
    >
      <div
        onPointerDown={(e) => !isDesktop() && controls.start(e)}
        className="shrink-0 touch-none px-4 pb-3 pt-2.5 lg:px-6 lg:pt-6"
      >
        <button
          type="button"
          aria-label={snap === "full" ? "Lower the list" : "Raise the list"}
          onClick={() => onSnap(snap === "full" ? "half" : snap === "half" ? "full" : "half")}
          className="mx-auto mb-3 block h-[5px] w-11 rounded-full bg-white shadow-[0_1px_2px_rgb(51_25_15/0.18)] lg:hidden"
        />
        {top}
      </div>
      <motion.div style={{ paddingBottom: listPad }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 lg:px-6 lg:pb-6!">
        {children}
      </motion.div>
    </motion.section>
  );
}
