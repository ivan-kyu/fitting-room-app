"use client";

import { useState, type ReactNode } from "react";

/**
 * A photo whose frame (rounded corners, shadow) hugs the image exactly at any box size,
 * with optional overlays on top. Becomes a button when given onClick.
 */
export function PhotoFrame({
  src,
  alt,
  onClick,
  label,
  imgClassName = "",
  children,
}: {
  src: string;
  alt: string;
  onClick?: () => void;
  label?: string;
  imgClassName?: string;
  children?: ReactNode;
}) {
  const [ratio, setRatio] = useState(9 / 16);
  const style = { aspectRatio: ratio, width: `min(100cqw, calc(100cqh * ${ratio}))` };
  const className = "relative overflow-hidden rounded-[14px] bg-paper-2 shadow-float";
  const content = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- signed or local URLs, sized by their own aspect */}
      <img
        src={src}
        alt={alt}
        onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 9 / 16)}
        className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
      />
      {children}
    </>
  );

  return (
    <div className="flex h-full w-full items-center justify-center [container-type:size]">
      {onClick ? (
        <button type="button" onClick={onClick} aria-label={label} style={style} className={className}>
          {content}
        </button>
      ) : (
        <div style={style} className={className}>
          {content}
        </div>
      )}
    </div>
  );
}

/** The slow light sweep laid over a photo while AI works on it. */
export const Sweep = () => (
  <span
    aria-hidden
    className="absolute inset-0 animate-sweep bg-[linear-gradient(105deg,transparent_35%,rgb(255_250_244/0.55)_50%,transparent_65%)] bg-size-[250%_100%]"
  />
);
