import { useSattvaStore } from '@/store/useSattvaStore';

export function SettingsPage() {
  const { theme, setTheme, locale, setLocale, playbackRate, setPlaybackRate } = useSattvaStore();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">Settings</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
          Customize appearance, language, playback defaults, and attributions.
        </p>
      </div>

      {/* Appearance */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">Appearance</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Theme</span>
          <div className="flex rounded-full border border-[var(--sattva-border-subtle)] p-1">
            {(['dark', 'light'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-wider transition ${
                  theme === mode ? 'bg-azure-500 text-white' : 'text-[var(--sattva-text-muted)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Content & Language */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">Content Language</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Primary Corpus Language</span>
          <div className="flex rounded-full border border-[var(--sattva-border-subtle)] p-1">
            {[
              { code: 'en' as const, label: 'English' },
              { code: 'hi' as const, label: 'Hindi' },
            ].map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLocale(lang.code)}
                className={`rounded-full px-4 py-1 text-xs font-semibold transition ${
                  locale === lang.code
                    ? 'bg-azure-500 text-white'
                    : 'text-[var(--sattva-text-muted)]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Playback */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">Playback</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Default Audio Speed</span>
          <div className="flex gap-1.5">
            {[0.75, 1.0, 1.25, 1.5].map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => setPlaybackRate(speed)}
                className={`rounded-full px-3 py-1 text-xs font-mono ${
                  playbackRate === speed
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)]'
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* About & Attribution */}
      <section className="sattva-card space-y-2 p-6">
        <h2 className="sattva-eyebrow text-azure-300">About &amp; Attributions</h2>
        <p className="text-sm text-[var(--sattva-text-secondary)]">
          Sattva is a free, ad-free companion to Osho’s recorded talks, quotes, and meditations.
          Every quote and transcript passage displays its source work and year.
        </p>
        <p className="text-xs text-[var(--sattva-text-muted)]">Version 1.0.0 · Azure Design System</p>
      </section>
    </div>
  );
}
