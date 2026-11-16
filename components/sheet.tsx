"use client";

import { animate, motion, useDragControls, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";

export type Snap = "peek" | "half" | "full";
export const HEADER_H = 64;
const GAP = 8;
const PEEK = 112;
export const SPRING = { type: "spring", stiffness: 380, damping: 28, mass: 1 } as const;
/** A finger must travel this far before a touch on the list counts as a drag rather than a tap. */
const SLOP = 8;
/** iOS scroll deceleration (UIScrollView "normal"): velocity kept per millisecond of a fling. */
const DECAY = 0.998;

/** Sheet offsets (translateY from fully open) for the current viewport. */
export function useSnapPoints() {
  const [h, setH] = useState(844);
  useEffect(() => {
    const read = () => setH(window.innerHeight);
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  return useMemo(() => {
    const sheetH = h - HEADER_H - GAP;
    return { full: 0, half: Math.max(0, Math.round(h * 0.6) - HEADER_H - GAP), peek: Math.max(0, sheetH - PEEK) } satisfies Record<Snap, number>;
  }, [h]);
}

export const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

/** One finger on the list. `scroll` is the list's offset kept as a float (the browser rounds scrollTop). */
type Touch = {
  id: number;
  startY: number;
  lastY: number;
  dragging: boolean;
  scroll: number;
  sheetMoved: boolean;
  /** What the finger moved last; it decides what keeps going after release. */
  mover: "sheet" | "list" | null;
  /** Recent finger positions (last 100ms) for the release velocity. */
  trail: { t: number; y: number }[];
};

/** Finger velocity in px/ms (down is positive) from the last 100ms; 0 if it rested before lifting. */
function velocity(trail: Touch["trail"], now: number) {
  const first = trail[0];
  const last = trail.at(-1);
  if (!first || !last || now - last.t > 60 || last.t === first.t) return 0;
  return (last.y - first.y) / (last.t - first.t);
}

/**
 * iOS-style sheet: translucent paper, real shadow, spring snapping between peek, half and full.
 * Dragged by its top bar. On a phone a finger on the list moves the sheet first and the list second, in one gesture:
 * up raises the sheet to full, then scrolls the list; down scrolls the list back to the top, then lowers the sheet.
 * That handoff can't be done with native scrolling (the browser locks a touch to one scroller), so on phones the list
 * scrolls by hand with iOS deceleration. On desktop it is a static right-hand panel with native scrolling.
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
  const list = useRef<HTMLDivElement>(null);
  const touch = useRef<Touch | null>(null);
  /** The list's momentum after a fling: animation frame and current speed (px/ms). */
  const glide = useRef({ frame: 0, v: 0 });
  /** A drag (or a tap that stopped a fling) must not also press the row under the finger. */
  const swallowClick = useRef(false);
  /** Release speed handed to the spring of the next snap, so a fling carries on instead of restarting from rest. */
  const fling = useRef(0);

  useEffect(() => {
    if (isDesktop()) return void y.set(0);
    const a = animate(y, points[snap], { ...SPRING, velocity: fling.current });
    fling.current = 0;
    return () => a.stop();
  }, [snap, points, y]);

  // A drag on the list must never become a native scroll or a page bounce (belt and braces with touch-none on iOS).
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const block = (e: TouchEvent) => touch.current && e.cancelable && e.preventDefault();
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);

  useEffect(() => () => cancelAnimationFrame(glide.current.frame), []);

  const settle = useCallback(
    (velocity: number) => {
      const projected = y.get() + velocity * 0.18;
      const nearest = (Object.keys(points) as Snap[]).reduce((a, b) => (Math.abs(points[a] - projected) < Math.abs(points[b] - projected) ? a : b));
      if (nearest === snap) animate(y, points[snap], { ...SPRING, velocity });
      else {
        fling.current = velocity;
        onSnap(nearest);
      }
    },
    [points, snap, onSnap, y],
  );

  /** Stops a running fling; true if it was still moving fast enough that the touch was meant to stop it. */
  function stopGlide() {
    cancelAnimationFrame(glide.current.frame);
    const moving = Math.abs(glide.current.v) > 0.1;
    glide.current = { frame: 0, v: 0 };
    return moving;
  }

  /** Lets the list coast after a fling (v in px/ms, positive scrolls down), slowing like iOS, stopping at either end. */
  function startGlide(from: number, v: number) {
    const el = list.current;
    if (!el || Math.abs(v) < 0.05) return;
    let pos = from;
    let then = performance.now();
    const step = (now: number) => {
      const dt = Math.min(Math.max(now - then, 0), 40);
      then = now;
      pos += v * dt;
      v *= DECAY ** dt;
      const max = el.scrollHeight - el.clientHeight;
      pos = Math.min(Math.max(pos, 0), max);
      el.scrollTop = pos;
      const going = pos > 0 && pos < max && Math.abs(v) > 0.02;
      glide.current = { frame: going ? requestAnimationFrame(step) : 0, v: going ? v : 0 };
    };
    glide.current = { frame: requestAnimationFrame(step), v };
  }

  /** Spends a finger move (dy > 0 is down) on the sheet and the list, in iOS order. */
  function move(t: Touch, dy: number) {
    const el = list.current!;
    const max = el.scrollHeight - el.clientHeight;
    if (dy < 0) {
      const raise = Math.max(dy, Math.min(0, points.full - y.get()));
      if (raise < 0) {
        y.set(y.get() + raise);
        t.sheetMoved = true;
        t.mover = "sheet";
      }
      const rest = dy - raise;
      if (rest < 0) {
        t.scroll = Math.min(t.scroll - rest, Math.max(max, 0));
        el.scrollTop = t.scroll;
        t.mover = "list";
      }
    } else if (dy > 0) {
      const back = Math.min(dy, t.scroll);
      if (back > 0) {
        t.scroll -= back;
        el.scrollTop = t.scroll;
        t.mover = "list";
      }
      const rest = dy - back;
      if (rest > 0) {
        y.set(Math.min(y.get() + rest, points.peek));
        t.sheetMoved = true;
        t.mover = "sheet";
      }
    }
  }

  function onListDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" || !e.isPrimary || isDesktop()) return;
    swallowClick.current = stopGlide();
    const scroll = e.currentTarget.scrollTop;
    touch.current = { id: e.pointerId, startY: e.clientY, lastY: e.clientY, dragging: false, scroll, sheetMoved: false, mover: null, trail: [] };
  }

  function onListMove(e: PointerEvent<HTMLDivElement>) {
    const t = touch.current;
    if (!t || e.pointerId !== t.id) return;
    if (!t.dragging) {
      if (Math.abs(e.clientY - t.startY) < SLOP) return;
      // From here the finger drives the sheet and list; the slop itself is not spent, so nothing jumps.
      t.dragging = true;
      t.lastY = e.clientY;
      swallowClick.current = true;
      y.stop();
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    move(t, e.clientY - t.lastY);
    t.lastY = e.clientY;
    t.trail.push({ t: e.timeStamp, y: e.clientY });
    while (e.timeStamp - t.trail[0].t > 100) t.trail.shift();
  }

  function onListUp(e: PointerEvent<HTMLDivElement>) {
    const t = touch.current;
    if (!t || e.pointerId !== t.id) return;
    touch.current = null;
    if (!t.dragging) return;
    const v = e.type === "pointercancel" ? 0 : velocity(t.trail, e.timeStamp);
    // The sheet lands on a snap point; if the list moved last, the sheet is already at full and the list coasts on.
    if (t.sheetMoved) settle(t.mover === "sheet" ? v * 1000 : 0);
    if (t.mover === "list") startGlide(t.scroll, -v);
  }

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
        onPointerDown={(e) => {
          stopGlide();
          if (!isDesktop()) controls.start(e);
        }}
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
      <motion.div
        ref={list}
        style={{ paddingBottom: listPad }}
        onPointerDown={onListDown}
        onPointerMove={onListMove}
        onPointerUp={onListUp}
        onPointerCancel={onListUp}
        onClickCapture={(e) => {
          // Keyboard presses (detail 0) always go through.
          if (swallowClick.current && e.detail > 0) {
            e.preventDefault();
            e.stopPropagation();
          }
          swallowClick.current = false;
        }}
        className="min-h-0 flex-1 touch-none overflow-y-auto overscroll-contain px-4 lg:touch-auto lg:px-6 lg:pb-6!"
      >
        {children}
      </motion.div>
    </motion.section>
  );
}
