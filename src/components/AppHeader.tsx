/** The teal band at the top of every screen, with an optional back button. */
export default function AppHeader({ backLabel, onBack }: { backLabel?: string; onBack?: () => void }) {
  return (
    <header className="bg-gradient-to-br from-brand to-brand-light px-4 py-6">
      <div className="mx-auto flex max-w-md md:max-w-3xl lg:max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-3 font-heading font-semibold whitespace-nowrap text-on-brand">
          <span className="grid size-10 place-items-center rounded-xl bg-card" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 28 28">
              <rect x="3" y="3" width="22" height="22" rx="6" className="fill-brand" />
              <path d="M9 10h10M9 14.5h7M9 19h4" className="stroke-on-brand" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="19" cy="19" r="2.6" className="fill-soon" />
            </svg>
          </span>
          Yaadly
        </div>
        {backLabel && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-semibold whitespace-nowrap text-brand"
          >
            ← {backLabel}
          </button>
        )}
      </div>
    </header>
  );
}
