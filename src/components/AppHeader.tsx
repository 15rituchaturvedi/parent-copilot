import HeaderDoodles from "./HeaderDoodles";

/** The coloured band at the top of every screen, with an optional back button. */
export default function AppHeader({ backLabel, onBack }: { backLabel?: string; onBack?: () => void }) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-brand to-brand-light py-6">
      <HeaderDoodles />
      <div className="relative mx-auto flex max-w-md md:max-w-3xl lg:max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-3 text-on-brand">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-card" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 28 28">
              <rect x="1" y="1" width="26" height="26" rx="7" className="fill-brand" />
              <path d="M14 6.5c-3.5 0-5.9 2.7-5.9 6.3v3.5l-1.9 2.7h15.6l-1.9-2.7v-3.5c0-3.6-2.4-6.3-5.9-6.3z" className="fill-on-brand" />
              <circle cx="14" cy="21.3" r="2" className="fill-soon" />
              <path d="M20.6 6.6l1.4-1.8M21.9 9.3l2.2-.6" className="stroke-soon" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-heading text-title leading-tight font-bold">Bellara</span>
            <span className="text-xs leading-snug opacity-90 md:text-sm">Your little one&apos;s school news, minus the noise.</span>
          </span>
        </div>
        {backLabel && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-semibold whitespace-nowrap text-brand"
          >
            ← {backLabel}
          </button>
        )}
      </div>
    </header>
  );
}
