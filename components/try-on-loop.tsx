"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/** Three women (white brunette, Black, Indonesian) in three Bali store styles, each scaled to the placeholder model's exact height and position (provenance in each .json). */
const FRAMES = ["/try-on-loop/1-halter.webp", "/try-on-loop/2-sarong-black.webp", "/try-on-loop/3-ochre-indonesian.webp"];

/** Sign-in hero: cross-fades through the frames every 2 s, so visitors see what a Look is before signing in. */
export function TryOnLoop() {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setShown((n) => (n + 1) % FRAMES.length), 2000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="absolute inset-0" aria-hidden>
      {FRAMES.map((src, n) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          priority={n === 0}
          sizes="(max-width: 448px) 100vw, 448px"
          className={`object-contain mix-blend-multiply transition-opacity duration-700 ease-(--ease-out-expo) ${n === shown ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}
