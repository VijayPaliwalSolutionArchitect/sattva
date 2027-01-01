import { SpotlightCard } from '@/components/ui/SpotlightCard';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <span className="sattva-eyebrow text-azure-300">Legal &amp; DPDP Compliance</span>
        <h1 className="mt-1 font-display text-3xl font-semibold italic md:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-[var(--sattva-text-muted)]">
          Effective Date: January 1, 2027 · Sattva (SHIVAM ITCS)
        </p>
      </div>

      <SpotlightCard className="space-y-4 p-6 text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
        <section>
          <h2 className="font-serif text-lg font-semibold text-[var(--sattva-text-primary)]">
            1. Guest-First &amp; Ad-Free Commitment
          </h2>
          <p className="mt-1">
            Sattva does not display advertisements, sell personal data, or run third-party ad
            trackers. You can browse quotes, talks, meditations, and keep a local contemplation
            journal without creating an account.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-lg font-semibold text-[var(--sattva-text-primary)]">
            2. Data Processed by Ask Companion
          </h2>
          <p className="mt-1">
            When you submit a question to the Ask Companion feature, your query text is sent over
            HTTPS to our API solely to retrieve relevant transcript passages and return a grounded
            response.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-lg font-semibold text-[var(--sattva-text-primary)]">
            3. Data Erasure &amp; Grievance Contact (India DPDP)
          </h2>
          <p className="mt-1">
            To request data export, correction, or complete erasure, or to submit a content
            attribution/takedown notice, contact{' '}
            <a href="mailto:support@shivamitai.com" className="text-azure-300 underline">
              support@shivamitai.com
            </a>
            .
          </p>
        </section>
      </SpotlightCard>
    </div>
  );
}
