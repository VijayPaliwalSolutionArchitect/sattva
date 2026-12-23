import { useEffect, useState } from 'react';
import { KeyRound, Mail, X } from 'lucide-react';
import { webConfig } from '@/config/env';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

interface AccountAuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AccountAuthModal({ open, onClose }: AccountAuthModalProps) {
  const { deviceToken, setAccessToken, setUserProfile } = useSattvaStore();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devPreview, setDevPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setStep('email');
      setCode('');
      setDevPreview(null);
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await sattvaApi.requestOtp(email.trim());
      setDevPreview(res.dev_otp_preview);
      if (res.dev_otp_preview) {
        setCode(res.dev_otp_preview);
      }
      setStep('code');
    } catch {
      setError('Could not send verification code. Check your email and connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length !== 6) return;
    setLoading(true);
    setError(null);
    try {
      const tokens = await sattvaApi.verifyOtp(email.trim(), code.trim(), deviceToken);
      setAccessToken(tokens.access_token);
      const profile = await sattvaApi.getMe(tokens.access_token);
      setUserProfile(profile);
      onClose();
    } catch {
      setError('Invalid or expired verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!webConfig.googleClientId) {
      setError(
        'Google Sign-In requires VITE_GOOGLE_CLIENT_ID in apps/web/.env (Email OTP is active right now).',
      );
      return;
    }
    const g = (window as unknown as {
      google?: {
        accounts?: {
          id?: {
            initialize: (cfg: {
              client_id: string;
              callback: (resp: { credential: string }) => void;
            }) => void;
            prompt: () => void;
          };
        };
      };
    }).google;

    if (!g?.accounts?.id) {
      setError('Google Identity script is not loaded.');
      return;
    }
    g.accounts.id.initialize({
      client_id: webConfig.googleClientId,
      callback: async (resp) => {
        try {
          const tokens = await sattvaApi.authGoogle(resp.credential, deviceToken);
          setAccessToken(tokens.access_token);
          const profile = await sattvaApi.getMe(tokens.access_token);
          setUserProfile(profile);
          onClose();
        } catch {
          setError('Google authentication could not be verified.');
        }
      },
    });
    g.accounts.id.prompt();
  };

  return (
    <div
      role="dialog"
      aria-label="Sign in or upgrade account"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="sattva-card-elevated w-full max-w-md space-y-5 p-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="sattva-eyebrow text-azure-300">Cross-Device Sync</span>
            <h2 className="mt-1 font-serif text-2xl font-semibold">Sign In to Sattva</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="flex size-9 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[var(--sattva-text-muted)]">
          Signing in upgrades your guest session and preserves all saved quotes, talks, and streaks.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleRequestOtp} className="space-y-3">
            <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
              Email Address
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-azure-300" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="meera@sattva.app"
                  className="w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] py-2.5 pl-10 pr-3 text-sm focus:border-azure-500 focus:outline-none"
                />
              </div>
            </label>
            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full rounded-full bg-gradient-to-r from-azure-500 to-azure-300 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-azure-500/25 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send 6-Digit Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            {devPreview && (
              <div className="rounded-xl border border-azure-300/30 bg-azure-500/10 px-3.5 py-2 text-xs text-azure-200">
                Dev Mode OTP Preview: <span className="font-mono font-bold">{devPreview}</span>
              </div>
            )}
            <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
              6-Digit Verification Code
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-azure-300" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] py-2.5 pl-10 pr-3 font-mono text-sm tracking-widest focus:border-azure-500 focus:outline-none"
                />
              </div>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('email')}
                className="rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2.5 text-xs font-semibold"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || code.trim().length !== 6}
                className="flex-1 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 py-2.5 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        )}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--sattva-border-subtle)]" />
          <span className="mx-3 text-[11px] uppercase tracking-wider text-[var(--sattva-text-muted)]">
            or
          </span>
          <div className="flex-grow border-t border-[var(--sattva-border-subtle)]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] py-2.5 text-xs font-semibold text-[var(--sattva-text-primary)] transition hover:border-azure-300"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}
