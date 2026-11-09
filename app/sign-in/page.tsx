import Image from "next/image";
import { signInWithGoogle } from "../actions";

const ERRORS: Record<string, string> = {
  invite: "This fitting room is invite-only for now. Ask the owners to add your email.",
  google: "Google sign-in didn't finish. Try once more.",
};

export default async function SignIn({ searchParams }: PageProps<"/sign-in">) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
      <p className="border-b border-ink pb-4 font-display text-[30px] leading-none tracking-[-0.02em]">the fitting room</p>

      <div className="relative mt-4 min-h-0 flex-1">
        <Image
          src="/mirror-placeholder.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          className="object-contain mix-blend-multiply"
        />
      </div>

      <h1 className="mt-2 text-balance text-center font-display text-[clamp(2.75rem,12vw,3.5rem)] leading-[0.95] tracking-[-0.03em]">
        Find your kind of store.
      </h1>
      <p className="mx-auto mt-3 max-w-[32ch] text-center text-[14px] leading-snug text-ink-soft">
        Boutiques in Canggu, Pererenan and Seseh, tried on you before you ride over.
      </p>

      {message && (
        <p role="alert" className="mt-5 rounded-xl border border-rule bg-paper-2 px-4 py-3 text-center text-[13px] leading-snug">
          {message}
        </p>
      )}

      <form action={signInWithGoogle} className="mt-6">
        <button className="h-13 w-full rounded-full bg-ink text-[15px] font-bold text-paper shadow-float transition-transform duration-200 ease-(--ease-out-expo) active:scale-[0.98]">
          Continue with Google
        </button>
      </form>
      <p className="mt-3 text-center text-[12px] text-ink-soft">Invite only, for now.</p>
    </main>
  );
}
