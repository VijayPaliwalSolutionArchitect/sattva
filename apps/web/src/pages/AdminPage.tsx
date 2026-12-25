import { useState } from 'react';
import { CheckCircle2, Database, Lock, Server, ShieldCheck } from 'lucide-react';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { webConfig } from '@/config/env';

interface AdminOverview {
  infrastructure: {
    environment: string;
    database: string;
    redis: string;
    oauth_enabled: boolean;
  };
  counts: {
    works: number;
    talks: number;
    segments: number;
    quotes: number;
    users: number;
    meditation_sessions: number;
  };
  reports: Array<{
    id: string;
    item_type: string;
    item_id: string;
    reason: string;
    details: string | null;
    status: string;
    created_at: string;
  }>;
}

export function AdminPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadOverview = async (token: string) => {
    const res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/overview`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to load admin overview');
    setOverview((await res.json()) as AdminOverview);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!res.ok) {
        setError('Invalid administrator credentials.');
        return;
      }
      const data = (await res.json()) as { access_token: string };
      setAdminToken(data.access_token);
      await loadOverview(data.access_token);
    } catch {
      setError('Could not reach Core API on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveReport = async (reportId: string) => {
    if (!adminToken) return;
    await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/reports/${reportId}?status=resolved`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadOverview(adminToken);
  };

  if (!adminToken || !overview) {
    return (
      <div className="mx-auto max-w-md py-8">
        <SpotlightCard className="p-8">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-azure-500/15 text-azure-300">
              <ShieldCheck className="size-6" />
            </div>
            <div>
              <span className="sattva-eyebrow text-azure-300">Sattva Operations</span>
              <h1 className="font-display text-2xl font-semibold italic">Admin Console</h1>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
              Admin Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sattva.app"
                className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3.5 py-2.5 text-sm focus:border-azure-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
              Password
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-azure-300" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] py-2.5 pl-10 pr-3 text-sm focus:border-azure-500 focus:outline-none"
                />
              </div>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-azure-500 to-azure-300 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-azure-500/25 disabled:opacity-50"
            >
              {loading ? 'Signing In...' : 'Sign In to Admin'}
            </button>
          </form>
        </SpotlightCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="sattva-eyebrow text-azure-300">Operations &amp; Telemetry</span>
          <h1 className="mt-1 font-display text-3xl font-semibold italic md:text-4xl">
            Admin Console
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setAdminToken(null);
            setOverview(null);
          }}
          className="rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold hover:border-azure-300"
        >
          Lock Console
        </button>
      </div>

      {/* Infrastructure Health */}
      <div className="grid gap-4 md:grid-cols-2">
        <SpotlightCard className="p-6">
          <div className="flex items-center gap-3">
            <Database className="size-5 text-azure-300" />
            <h2 className="sattva-eyebrow text-azure-300">Database Engine</h2>
          </div>
          <p className="mt-2 font-serif text-xl font-semibold">
            {overview.infrastructure.database}
          </p>
          <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
            Environment: {overview.infrastructure.environment}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-6">
          <div className="flex items-center gap-3">
            <Server className="size-5 text-azure-300" />
            <h2 className="sattva-eyebrow text-azure-300">Redis &amp; Cache Layer</h2>
          </div>
          <p className="mt-2 font-serif text-xl font-semibold">{overview.infrastructure.redis}</p>
          <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
            OAuth Enabled: {overview.infrastructure.oauth_enabled ? 'Yes' : 'No'}
          </p>
        </SpotlightCard>
      </div>

      {/* Corpus & Usage Counts */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Object.entries(overview.counts).map(([key, value]) => (
          <SpotlightCard key={key} className="p-4 text-center">
            <p className="font-mono text-2xl font-bold text-azure-300">{value}</p>
            <p className="sattva-eyebrow mt-1 text-[10px] text-[var(--sattva-text-muted)]">
              {key.replaceAll('_', ' ')}
            </p>
          </SpotlightCard>
        ))}
      </div>

      {/* Attribution Reports Queue */}
      <SpotlightCard className="p-6">
        <h2 className="sattva-eyebrow mb-4 text-azure-300">Attribution &amp; Transcript Reports</h2>
        {overview.reports.length === 0 ? (
          <p className="text-sm text-[var(--sattva-text-muted)]">No open reports in queue.</p>
        ) : (
          <div className="space-y-3">
            {overview.reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--sattva-border-subtle)] p-4"
              >
                <div>
                  <span className="sattva-eyebrow text-azure-300">
                    {rep.item_type} · {rep.status}
                  </span>
                  <p className="mt-1 text-sm font-semibold">{rep.reason}</p>
                  {rep.details && (
                    <p className="text-xs text-[var(--sattva-text-muted)]">{rep.details}</p>
                  )}
                </div>
                {rep.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-azure-500 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="size-3.5" />
                    Resolve
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
