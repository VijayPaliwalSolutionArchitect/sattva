import { useState } from 'react';
import { LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SUPPORTED_LANGUAGES } from '@sattva/shared';
import { AccountAuthModal } from '@/components/AccountAuthModal';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

export function SettingsPage() {
  const {
    theme,
    setTheme,
    playbackRate,
    setPlaybackRate,
    userProfile,
    deviceToken,
    setAccessToken,
    setUserProfile,
    signOut,
  } = useSattvaStore();
  const { t, locale, setLocale } = useTranslation();
  const [authOpen, setAuthOpen] = useState(false);

  const handleSignOut = async () => {
    signOut();
    try {
      const freshToken = useSattvaStore.getState().deviceToken;
      const tokens = await sattvaApi.authGuest(freshToken, locale, theme);
      setAccessToken(tokens.access_token);
      const profile = await sattvaApi.getMe(tokens.access_token);
      setUserProfile(profile);
    } catch {
      // Offline guest fallback
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">{t.settings.title}</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">{t.settings.subtitle}</p>
      </div>

      {/* Account */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">Account</h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-full bg-azure-500/15 text-azure-300">
              <UserCheck className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">
                {userProfile?.email ?? userProfile?.display_name ?? 'Seeker (Guest)'}
              </p>
              <p className="text-xs text-[var(--sattva-text-muted)]">
                {userProfile?.auth_provider === 'email_otp'
                  ? 'Verified via Email OTP'
                  : userProfile?.auth_provider === 'google'
                    ? 'Verified via Google'
                    : `Guest session (${deviceToken.slice(0, 12)}…)`}
              </p>
            </div>
          </div>

          {userProfile && userProfile.auth_provider !== 'guest' ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--sattva-text-secondary)] hover:border-azure-300"
            >
              <LogOut className="size-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-azure-500/25"
            >
              Sign In / Sync
            </button>
          )}
        </div>
      </section>

      {/* Appearance */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">{t.settings.appearance}</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{t.settings.themeLabel}</span>
          <div className="flex rounded-full border border-[var(--sattva-border-subtle)] p-1">
            {(
              [
                { mode: 'dark' as const, label: 'Blue (Azure)' },
                { mode: 'light' as const, label: 'Amber' },
              ] as const
            ).map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                aria-label={mode}
                className={`rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-wider transition ${
                  theme === mode ? 'bg-azure-500 text-white' : 'text-[var(--sattva-text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7-Language Selector */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">{t.settings.languageSection}</h2>
        <p className="text-sm font-medium">{t.settings.languageLabel}</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLocale(lang.code)}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                locale === lang.code
                  ? 'border-azure-500 bg-azure-500/15 text-[var(--sattva-text-primary)]'
                  : 'border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
              }`}
            >
              <div>
                <p className="text-sm font-semibold">{lang.nativeName}</p>
                <p className="text-[11px] text-[var(--sattva-text-muted)]">{lang.name}</p>
              </div>
              <span className="font-mono text-[10px] uppercase text-azure-300">{lang.code}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Playback */}
      <section className="sattva-card space-y-4 p-6">
        <h2 className="sattva-eyebrow text-azure-300">{t.settings.playbackSection}</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{t.settings.playbackSpeed}</span>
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
        <h2 className="sattva-eyebrow text-azure-300">{t.settings.aboutSection}</h2>
        <p className="text-sm text-[var(--sattva-text-secondary)]">{t.settings.aboutBody}</p>
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-[var(--sattva-text-muted)]">
            Version 1.0.0 · 7 Languages · Blue &amp; Amber Design System
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-azure-300 hover:underline"
          >
            <ShieldCheck className="size-3.5" />
            Admin Console
          </Link>
        </div>
      </section>

      <AccountAuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
