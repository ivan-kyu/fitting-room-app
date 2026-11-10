"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { deleteBasePhoto } from "@/app/actions";
import { createClient } from "@/lib/supabase/browser";
import { CameraIcon, CloseIcon, FlipIcon, TrashIcon } from "./icons";
import { PhotoFrame, Sweep } from "./photo-frame";

type Issue = { code: string; message: string };
type Step =
  | { kind: "choose" }
  | { kind: "camera" }
  | { kind: "checking"; preview: string }
  | { kind: "result"; preview: string; verdict: "ok" | "warn" | "block"; issues: Issue[] }
  | { kind: "error"; message: string };

const MAX_H = 2000;

/** Resize to at most MAX_H tall and encode as JPEG. */
function toJpeg(source: CanvasImageSource, w: number, h: number): Promise<Blob> {
  const scale = Math.min(1, MAX_H / h);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.88));
}

/** Shows her current Base Photo; take or choose a new one (uploaded to her private folder and checked), or delete it. */
export function BasePhotoFlow({
  userId,
  current,
  onClose,
  onAccepted,
  onDeleted,
}: {
  userId: string;
  current: string | null;
  onClose: () => void;
  onAccepted: (preview: string) => void;
  onDeleted: () => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "choose" });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    try {
      await deleteBasePhoto();
      onDeleted();
    } catch {
      setStep({ kind: "error", message: "That photo didn’t delete. Check your connection and try again." });
    }
  }

  async function submit(blob: Blob) {
    const preview = URL.createObjectURL(blob);
    setStep({ kind: "checking", preview });
    try {
      const path = `${userId}/base-${Date.now()}.jpg`;
      const { error } = await createClient().storage.from("private").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const res = await fetch("/api/base-photo", { method: "POST", body: JSON.stringify({ path }) });
      if (!res.ok) throw new Error(String(res.status));
      const { verdict, issues } = (await res.json()) as { verdict: "ok" | "warn" | "block"; issues: Issue[] };
      if (verdict === "ok") return onAccepted(preview);
      setStep({ kind: "result", preview, verdict, issues });
    } catch {
      setStep({ kind: "error", message: "That didn’t upload. Check your connection and try again." });
    }
  }

  async function pickFile(file: File) {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    await submit(await toJpeg(bitmap, bitmap.width, bitmap.height));
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Your Base Photo"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col bg-paper"
    >
      {step.kind === "camera" ? (
        <Camera onCancel={() => setStep({ kind: "choose" })} onCapture={submit} />
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-[30px] leading-none tracking-[-0.02em]">Your Base Photo</p>
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full hover:bg-ink/5">
              <CloseIcon />
            </button>
          </div>

          <div className="relative my-5 min-h-0 flex-1">
            {"preview" in step ? (
              <div className="absolute inset-0">
                <PhotoFrame src={step.preview} alt="Your photo">
                  {step.kind === "checking" && <Sweep />}
                </PhotoFrame>
              </div>
            ) : current && step.kind === "choose" ? (
              <div className="absolute inset-0">
                <PhotoFrame src={current} alt="Your Base Photo" />
              </div>
            ) : (
              <BodyGuide className="absolute inset-0 h-full w-full text-ink/35" />
            )}
          </div>

          <div aria-live="polite">
            {step.kind === "choose" && (
              <p className="text-[14px] leading-snug text-ink-soft">
                {current
                  ? "Every look starts from this photo. For a new one, stand back and face the camera, head to feet in the frame. Only you can see it."
                  : "Stand back and face the camera, head to feet in the frame. Fitted clothes and even light work best. Only you can see this photo."}
              </p>
            )}
            {step.kind === "checking" && <p className="text-[14px] text-ink-soft">Checking your photo…</p>}
            {step.kind === "error" && <p className="text-[14px]">{step.message}</p>}
            {step.kind === "result" && (
              <div>
                <p className="font-display text-[26px] leading-tight">
                  {step.verdict === "block" ? "Let’s take that one again." : "This works, with a tip or two."}
                </p>
                <ul className="mt-2 space-y-1 text-[14px] leading-snug text-ink-soft">
                  {step.issues.map((i) => (
                    <li key={i.code}>{i.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-2.5">
            {step.kind === "result" && step.verdict === "warn" ? (
              <>
                <PrimaryButton onClick={() => onAccepted(step.preview)}>Keep this photo</PrimaryButton>
                <SecondaryButton onClick={() => setStep({ kind: "choose" })}>Take another</SecondaryButton>
              </>
            ) : step.kind !== "checking" ? (
              <>
                <PrimaryButton onClick={() => setStep({ kind: "camera" })}>
                  <CameraIcon size={20} /> Take photo
                </PrimaryButton>
                <SecondaryButton onClick={() => fileRef.current?.click()}>Choose from library</SecondaryButton>
                {current && step.kind === "choose" && (
                  <button
                    type="button"
                    onClick={remove}
                    onBlur={() => setConfirmDelete(false)}
                    className="mx-auto flex h-11 items-center gap-1.5 px-3 text-[13px] text-ink-soft underline decoration-rule underline-offset-4 hover:text-ink"
                  >
                    <TrashIcon size={17} /> {confirmDelete ? "Tap again to delete your photo" : "Delete this photo"}
                  </button>
                )}
              </>
            ) : null}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void pickFile(file);
            }}
          />
        </div>
      )}
    </motion.div>
  );
}

function Camera({ onCancel, onCapture }: { onCancel: () => void; onCapture: (blob: Blob) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [count, setCount] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing, height: { ideal: 1920 } }, audio: false })
      .then((s) => {
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setFailed(true));
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [facing]);

  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      const v = video.current!;
      void toJpeg(v, v.videoWidth, v.videoHeight).then(onCapture);
      return;
    }
    const t = setTimeout(() => setCount(count - 1), 1000);
    return () => clearTimeout(t);
  }, [count, onCapture]);

  if (failed)
    return (
      <div className="mx-auto flex max-w-sm flex-1 flex-col justify-center gap-4 px-6 text-center">
        <p className="font-display text-[28px] leading-tight">The camera is switched off for this site.</p>
        <p className="text-[14px] text-ink-soft">Allow camera access in your browser settings, or choose a photo from your library instead.</p>
        <SecondaryButton onClick={onCancel}>Back</SecondaryButton>
      </div>
    );

  return (
    <div className="relative flex-1 overflow-hidden bg-ink">
      <video ref={video} autoPlay playsInline muted className={`h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
      <BodyGuide className="pointer-events-none absolute inset-x-0 top-[6%] mx-auto h-[86%] text-white/70" />
      {count !== null && count > 0 && (
        <motion.p
          key={count}
          initial={{ opacity: 0, scale: 1.3 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 grid place-items-center font-display text-[140px] leading-none text-white"
          aria-live="assertive"
        >
          {count}
        </motion.p>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-8 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-6">
        <button type="button" onClick={onCancel} aria-label="Cancel" className="grid size-12 place-items-center rounded-full bg-white/15 text-white backdrop-blur">
          <CloseIcon />
        </button>
        <button
          type="button"
          onClick={() => setCount(5)}
          disabled={count !== null}
          aria-label="Take photo in 5 seconds"
          className="grid size-[74px] place-items-center rounded-full border-[3px] border-white disabled:opacity-60"
        >
          <span className="text-[13px] font-bold text-white">5s</span>
        </button>
        <button
          type="button"
          onClick={() => setFacing(facing === "user" ? "environment" : "user")}
          aria-label="Switch camera"
          className="grid size-12 place-items-center rounded-full bg-white/15 text-white backdrop-blur"
        >
          <FlipIcon />
        </button>
      </div>
    </div>
  );
}

/** A dressmaker's croquis: where to stand. Used as the camera guide and the empty photo frame. */
function BodyGuide({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 300" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 4" strokeLinecap="round" className={className} aria-hidden>
      <ellipse cx="60" cy="26" rx="13" ry="16" />
      <path d="M54 41v7c-11 2-20 6-23 15l-6 52 6 1M66 41v7c11 2 20 6 23 15l6 52-6 1" />
      <path d="M38 70l2 52-4 50 6 116h11l7-104 7 104h11l6-116-4-50 2-52" />
    </svg>
  );
}

function PrimaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-13 items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-bold text-paper shadow-float active:scale-[0.98]">
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-13 rounded-full border border-ink/30 text-[15px] hover:border-ink active:scale-[0.98]">
      {children}
    </button>
  );
}
