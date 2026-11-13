"use client";

import { motion } from "motion/react";
import { useState, useTransition } from "react";
import { saveModel, signOut } from "@/app/actions";
import { AI_JOB_IDS, AI_JOBS, type AiJob } from "@/lib/ai/models";
import { ChevronDownIcon } from "./icons";

export type Me = { id: string; email: string; isAdmin: boolean; basePhotoUrl: string | null; modelSettings: Record<string, string> };

/** Opens from the round Base Photo button: retake photo, Model settings (Admins), sign out. */
export function AccountMenu({ me, onRetake, onClose }: { me: Me; onRetake: () => void; onClose: () => void }) {
  const [view, setView] = useState<"menu" | "models">("menu");
  return (
    <>
      <button type="button" aria-label="Close menu" onClick={onClose} className="fixed inset-0 z-30 cursor-default" />
      <motion.div
        role="dialog"
        aria-label="Account"
        initial={{ opacity: 0, y: -8, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 480, damping: 32 }}
        className="absolute right-4 top-[60px] z-40 w-[min(calc(100vw-2rem),380px)] origin-top-right rounded-[20px] bg-paper-2/80 px-2.5 pb-1 pt-2.5 shadow-float backdrop-blur-[2px] lg:right-8"
      >
        {view === "menu" ? (
          <div>
            <p className="truncate px-[11px] pb-1 pt-3 text-[13px] text-ink-soft">{me.email}</p>
            <MenuItem onClick={onRetake}>{me.basePhotoUrl ? "Your photo" : "Add your photo"}</MenuItem>
            {me.isAdmin && <MenuItem onClick={() => setView("models")}>Model settings</MenuItem>}
            <form action={signOut}>
              <MenuItem type="submit">Sign out</MenuItem>
            </form>
          </div>
        ) : (
          <ModelSettings saved={me.modelSettings} onBack={() => setView("menu")} />
        )}
      </motion.div>
    </>
  );
}

function MenuItem({ children, onClick, type = "button" }: { children: React.ReactNode; onClick?: () => void; type?: "button" | "submit" }) {
  return (
    <button type={type} onClick={onClick} className="block w-full rounded-xl px-[11px] py-[11px] text-left font-display text-[26px] leading-none tracking-[-0.01em] transition-colors hover:bg-ink/5">
      {children}
    </button>
  );
}

function ModelSettings({ saved, onBack }: { saved: Record<string, string>; onBack: () => void }) {
  const [values, setValues] = useState(saved);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const commit = (job: AiJob, value: string) =>
    start(async () => {
      if ((saved[job] ?? "") === value) return;
      try {
        await saveModel(job, value);
        setStatus(`${AI_JOBS[job].label} saved`);
      } catch {
        setStatus("Couldn’t save. Try again.");
      }
    });

  return (
    <div className="max-h-[70dvh] overflow-y-auto p-2">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-[26px] leading-none">Model settings</p>
        <button type="button" onClick={onBack} className="text-[13px] underline underline-offset-4">
          Back
        </button>
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-ink-soft">Your choices apply to your account only. Leave a field empty for the default.</p>
      <div className="mt-4 space-y-4">
        {AI_JOB_IDS.map((job) => (
          <label key={job} className="block">
            <span className="font-display text-[19px]">{AI_JOBS[job].label}</span>
            <span className="relative mt-1 block">
              <input
                list={`models-${job}`}
                value={values[job] ?? ""}
                placeholder={AI_JOBS[job].default}
                onChange={(e) => setValues({ ...values, [job]: e.target.value })}
                onBlur={(e) => commit(job, e.target.value.trim())}
                spellCheck={false}
                className="block h-11 w-full rounded-xl border border-rule bg-paper pl-3 pr-9 text-[13px] placeholder:text-ink-soft/70 focus:border-ink focus:outline-none [&::-webkit-calendar-picker-indicator]:opacity-0"
              />
              <ChevronDownIcon size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            </span>
            <datalist id={`models-${job}`}>
              {AI_JOBS[job].suggestions.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
        ))}
      </div>
      <p className="mt-3 h-5 text-[12.5px] text-ink-soft" aria-live="polite">
        {pending ? "Saving…" : status}
      </p>
    </div>
  );
}
