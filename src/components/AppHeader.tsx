/** The coloured band at the top of every screen, with an optional back button. */
export default function AppHeader({ backLabel, onBack }: { backLabel?: string; onBack?: () => void }) {
  return (
    <header className="bg-gradient-to-br from-brand to-brand-light px-4 py-6">
      <div className="mx-auto flex max-w-md md:max-w-3xl lg:max-w-6xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3 text-on-brand">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-card" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 28 28">
              <rect x="3" y="3" width="22" height="22" rx="6" className="fill-brand" />
              <path d="M9 10h10M9 14.5h7M9 19h4" className="stroke-on-brand" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="19" cy="19" r="2.6" className="fill-soon" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-heading text-title leading-tight font-bold">Yaadly</span>
            <span className="text-xs leading-snug opacity-90 md:text-sm">Happy school days, organized.</span>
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
