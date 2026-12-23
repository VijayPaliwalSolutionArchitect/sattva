import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { QuoteDTO } from '@sattva/shared';
import { useTranslation } from '@/hooks/useTranslation';

type CardTemplate = 'azureGradient' | 'midnightInk' | 'mistLight' | 'serifEditorial';
type CardFormat = 'portrait' | 'story';

interface QuoteCardStudioModalProps {
  quote: QuoteDTO;
  open: boolean;
  onClose: () => void;
}

const TEMPLATES: { id: CardTemplate; label: string; bg: string }[] = [
  { id: 'azureGradient', label: 'Azure Gradient', bg: 'linear-gradient(135deg,#0D2B4E,#007FFF)' },
  { id: 'midnightInk', label: 'Midnight Ink', bg: '#0A1626' },
  { id: 'mistLight', label: 'Mist Light', bg: '#E6F2FF' },
  { id: 'serifEditorial', label: 'Deep Royal', bg: '#132436' },
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawQuoteCard(
  canvas: HTMLCanvasElement,
  quote: QuoteDTO,
  template: CardTemplate,
  format: CardFormat,
) {
  const width = 1080;
  const height = format === 'story' ? 1920 : 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Background
  if (template === 'azureGradient') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0D2B4E');
    grad.addColorStop(0.55, '#0057B8');
    grad.addColorStop(1, '#007FFF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (template === 'midnightInk') {
    ctx.fillStyle = '#0A1626';
    ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * 0.8, height * 0.2, 40, width * 0.8, height * 0.2, 650);
    glow.addColorStop(0, 'rgba(0, 127, 255, 0.22)');
    glow.addColorStop(1, 'rgba(10, 22, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  } else if (template === 'mistLight') {
    ctx.fillStyle = '#E6F2FF';
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = '#132436';
    ctx.fillRect(0, 0, width, height);
  }

  const isLight = template === 'mistLight';
  const primaryText = isLight ? '#0A1626' : '#FFFFFF';
  const mutedText = isLight ? '#233B54' : 'rgba(230, 242, 255, 0.80)';
  const accentColor = isLight ? '#007FFF' : '#66B2FF';

  // Subtle editorial border
  ctx.strokeStyle = isLight ? 'rgba(0, 87, 184, 0.22)' : 'rgba(102, 178, 255, 0.30)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // Header eyebrow: Theme + Quote Number
  ctx.fillStyle = accentColor;
  ctx.font = '600 24px Inter, sans-serif';
  const themeLabel = (quote.themes[0] ?? 'WISDOM').toUpperCase();
  ctx.fillText(`●  ${themeLabel}`, 108, 145);

  ctx.textAlign = 'right';
  ctx.fillStyle = mutedText;
  ctx.fillText(`N° ${quote.quote_number}`, width - 108, 145);
  ctx.textAlign = 'left';

  // Oversized opening quotation glyph
  ctx.fillStyle = accentColor;
  ctx.font = 'italic 140px Fraunces, Georgia, serif';
  ctx.fillText('“', 100, height * 0.32);

  // Quote body
  ctx.fillStyle = primaryText;
  ctx.font = 'italic 54px Fraunces, Georgia, serif';
  const lines = wrapText(ctx, quote.text, width - 216);
  const lineHeight = 78;
  const startY = height * 0.40;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 108, startY + idx * lineHeight);
  });

  // Short Azure divider rule
  const afterQuoteY = startY + lines.length * lineHeight + 48;
  ctx.fillStyle = accentColor;
  ctx.fillRect(108, afterQuoteY, 84, 5);

  // Attribution
  ctx.fillStyle = primaryText;
  ctx.font = '600 26px Inter, sans-serif';
  ctx.fillText('OSHO', 108, afterQuoteY + 58);

  ctx.fillStyle = mutedText;
  ctx.font = 'italic 30px Fraunces, Georgia, serif';
  const workLine = `${quote.work_title ?? 'Recorded Discourses'}${quote.work_year ? ` · ${quote.work_year}` : ''}`;
  ctx.fillText(workLine, 108, afterQuoteY + 104);

  // Footer Brand Mark
  ctx.fillStyle = primaryText;
  ctx.font = '600 34px Fraunces, Georgia, serif';
  ctx.fillText('Sattva', 108, height - 108);
  const sattvaWidth = ctx.measureText('Sattva').width;
  ctx.fillStyle = '#007FFF';
  ctx.fillText('.', 108 + sattvaWidth, height - 108);

  ctx.textAlign = 'right';
  ctx.fillStyle = mutedText;
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText('sattva.app · free for all', width - 108, height - 110);
  ctx.textAlign = 'left';
}

export function QuoteCardStudioModal({ quote, open, onClose }: QuoteCardStudioModalProps) {
  const { t } = useTranslation();
  const [template, setTemplate] = useState<CardTemplate>('azureGradient');
  const [format, setFormat] = useState<CardFormat>('portrait');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    drawQuoteCard(canvasRef.current, quote, template, format);
  }, [open, quote, template, format]);

  if (!open) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `sattva-quote-${quote.quote_number}-${format}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-label={t.quoteStudio.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="sattva-card-elevated grid w-full max-w-4xl gap-6 overflow-hidden p-6 md:grid-cols-12">
        {/* Live Canvas Preview */}
        <div className="flex items-center justify-center rounded-2xl bg-[var(--sattva-bg-base)] p-4 md:col-span-7">
          <canvas
            ref={canvasRef}
            className="max-h-[65vh] w-auto rounded-xl shadow-2xl"
          />
        </div>

        {/* Studio Controls */}
        <div className="flex flex-col justify-between space-y-6 md:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">{t.quoteStudio.title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Quote Card Studio"
                className="flex size-9 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
              {t.quoteStudio.subtitle}
            </p>

            {/* Template Picker */}
            <div className="mt-6">
              <span className="sattva-eyebrow text-azure-300">{t.quoteStudio.templateLabel}</span>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplate(tpl.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-medium transition ${
                      template === tpl.id
                        ? 'border-azure-500 bg-azure-500/15 text-[var(--sattva-text-primary)]'
                        : 'border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)]'
                    }`}
                  >
                    <span
                      className="size-5 shrink-0 rounded-full border border-white/20"
                      style={{ background: tpl.bg }}
                    />
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Format Picker */}
            <div className="mt-5">
              <span className="sattva-eyebrow text-azure-300">{t.quoteStudio.formatLabel}</span>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'portrait', label: t.quoteStudio.portrait },
                    { id: 'story', label: t.quoteStudio.story },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormat(fmt.id)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      format === fmt.id
                        ? 'border-azure-500 bg-azure-500 text-white'
                        : 'border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-azure-500/30 hover:brightness-110"
          >
            <Download className="size-4" />
            {t.quoteStudio.downloadPng}
          </button>
        </div>
      </div>
    </div>
  );
}
