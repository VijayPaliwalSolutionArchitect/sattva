import { useCallback, useEffect, useState, type DragEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileCode2,
  FileText,
  FileUp,
  Film,
  Globe,
  Headphones,
  Layers,
  Link2,
  Lock,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { webConfig } from '@/config/env';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

type AdminTab = 'overview' | 'ingest' | 'corpus' | 'reports' | 'settings';
type IngestMode = 'file' | 'text' | 'url';

interface AdminOverview {
  infrastructure: {
    environment: string;
    database: string;
    redis: string;
    oauth_enabled: boolean;
    video_playback_enabled?: boolean;
    auto_seed_dev_data?: boolean;
    admin_email?: string;
    default_page_limit?: number;
    rate_limit_public_per_min?: number;
    minio_configured?: boolean;
    minio_endpoint?: string;
    minio_bucket?: string;
    hostasia_configured?: boolean;
    hostasia_endpoint?: string;
    hostasia_bucket?: string;
    hostasia_region?: string;
    tts_online?: boolean;
    tts_engine?: string;
    tts_endpoint?: string;
    tts_loaded_languages?: string[];
    tts_cached_files?: number;
    tts_upload_to_s3?: boolean;
    tts_kokoro_version?: string | null;
    tts_torch_version?: string | null;
    tts_whisper_version?: string | null;
    tts_device?: string | null;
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

interface SupportedFormat {
  id: string;
  label: string;
  extensions: string;
  category: string;
}

interface PipelineStep {
  stage: string;
  status: string;
  message: string;
  at?: string;
}

interface IngestionJob {
  id: string;
  source_type: string;
  format: string;
  label: string;
  status: string;
  note: string;
  pipeline_steps?: PipelineStep[];
  created_at: string;
  work_id: string;
  work_slug: string;
  talk_id: string | null;
  talks_created: number;
  segments_created: number;
  quotes_created: number;
}

interface CorpusSnapshot {
  works: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle?: string | null;
    kind: 'series' | 'book' | 'qa_book';
    language: string;
    year?: number | null;
    description?: string | null;
  }>;
  talks: Array<{
    id: string;
    work_id?: string | null;
    slug: string;
    title: string;
    language: string;
    duration_sec?: number;
    summary?: string | null;
    audio_url: string | null;
    video_url: string | null;
    transcript_status: string;
    themes?: string[];
  }>;
  quotes: Array<{
    id: string;
    quote_number?: number;
    text: string;
    language?: string;
    themes: string[];
    work_id?: string | null;
  }>;
}

const ADMIN_TOKEN_KEY = 'sattva_admin_token';

const ADMIN_TABS: Array<{ id: AdminTab; path: string; label: string; icon: typeof ShieldCheck }> = [
  { id: 'overview', path: '/admin', label: 'Overview', icon: ShieldCheck },
  { id: 'ingest', path: '/admin/ingest', label: 'Input & Ingestion', icon: UploadCloud },
  { id: 'corpus', path: '/admin/corpus', label: 'Corpus & Quotes', icon: Layers },
  { id: 'reports', path: '/admin/reports', label: 'Reports', icon: FileText },
  { id: 'settings', path: '/admin/settings', label: 'Admin Settings', icon: Settings },
];

function resolveTab(pathname: string): AdminTab {
  if (pathname.startsWith('/admin/ingest')) return 'ingest';
  if (pathname.startsWith('/admin/corpus')) return 'corpus';
  if (pathname.startsWith('/admin/reports')) return 'reports';
  if (pathname.startsWith('/admin/settings')) return 'settings';
  return 'overview';
}

export function AdminPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = resolveTab(location.pathname);
  const { playTalk } = useSattvaStore();

  const [email, setEmail] = useState('admin@sattva.app');
  const [password, setPassword] = useState('');
  const [adminToken, setAdminToken] = useState<string | null>(() =>
    sessionStorage.getItem(ADMIN_TOKEN_KEY)
  );
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [formats, setFormats] = useState<SupportedFormat[]>([]);
  const [jobs, setJobs] = useState<IngestionJob[]>([]);
  const [corpus, setCorpus] = useState<CorpusSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Ingestion Studio state
  const [ingestMode, setIngestMode] = useState<IngestMode>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [textFormat, setTextFormat] = useState<
    'txt' | 'md' | 'json' | 'jsonl' | 'csv' | 'tsv' | 'srt' | 'vtt' | 'html'
  >('txt');
  const [remoteUrl, setRemoteUrl] = useState('');
  const [urlMediaType, setUrlMediaType] = useState<
    'article' | 'youtube' | 'audio' | 'video' | 'json' | 'srt'
  >('article');
  const [transcriptOverride, setTranscriptOverride] = useState('');

  // Shared metadata
  const [workTitle, setWorkTitle] = useState('Sattva Ingested Collection');
  const [talkTitle, setTalkTitle] = useState('');
  const [language, setLanguage] = useState('en');
  const [kind, setKind] = useState<'series' | 'book' | 'qa_book'>('series');
  const [themesRaw, setThemesRaw] = useState('meditation, awareness, silence');
  const [summary, setSummary] = useState('');
  const [extractQuotes, setExtractQuotes] = useState(true);
  const [storageTarget, setStorageTarget] = useState<'auto' | 'hostasia' | 'minio' | 'local'>('auto');
  const [storageTestMsg, setStorageTestMsg] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [ingestResult, setIngestResult] = useState<IngestionJob | null>(null);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [ttsGeneratingForId, setTtsGeneratingForId] = useState<string | null>(null);
  const [ttsStatusMsg, setTtsStatusMsg] = useState<string | null>(null);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [liveSteps, setLiveSteps] = useState<PipelineStep[]>([]);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [liveElapsedSec, setLiveElapsedSec] = useState(0);
  const [autoFilledHint, setAutoFilledHint] = useState<string | null>(null);

  // Admin-only Split & Curate Quotes state
  const [curateTalkId, setCurateTalkId] = useState<string | null>(null);
  const [curateLoading, setCurateLoading] = useState(false);
  const [curateData, setCurateData] = useState<{
    talk: { id: string; title: string; language: string; duration_sec: number; themes: string[] };
    segments: Array<{ id: string; idx: number; start_ms: number; end_ms: number | null; text: string }>;
    quotes: Array<{ id: string; quote_number: number; text: string; segment_id: string | null }>;
  } | null>(null);
  const [curateMsg, setCurateMsg] = useState<string | null>(null);
  const [splitTitle, setSplitTitle] = useState('');
  const [splitStartIdx, setSplitStartIdx] = useState(0);
  const [splitEndIdx, setSplitEndIdx] = useState(0);
  const [splitBusy, setSplitBusy] = useState(false);
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});

  // Corpus CRUD state
  const [crudEntity, setCrudEntity] = useState<'talks' | 'works' | 'quotes'>('talks');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [crudTitle, setCrudTitle] = useState('');
  const [crudSummary, setCrudSummary] = useState('');
  const [crudLanguage, setCrudLanguage] = useState('en');
  const [crudAudioUrl, setCrudAudioUrl] = useState('');
  const [crudVideoUrl, setCrudVideoUrl] = useState('');
  const [crudThemes, setCrudThemes] = useState('awareness, meditation');
  const [crudWorkKind, setCrudWorkKind] = useState<'series' | 'book' | 'qa_book'>('series');
  const [crudStatusMsg, setCrudStatusMsg] = useState<string | null>(null);

  const loadAdminData = useCallback(async (token: string) => {
    const headers = { Authorization: `Bearer ${token}` };
    const [ovRes, jobsRes, corpRes] = await Promise.all([
      fetch(`${webConfig.apiBaseUrl}/api/v1/admin/overview`, { headers }),
      fetch(`${webConfig.apiBaseUrl}/api/v1/admin/ingest/jobs`, { headers }),
      fetch(`${webConfig.apiBaseUrl}/api/v1/admin/corpus`, { headers }),
    ]);

    if (ovRes.status === 401 || ovRes.status === 403) {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      setAdminToken(null);
      setOverview(null);
      return;
    }
    if (!ovRes.ok) throw new Error('Failed to load admin overview');
    setOverview((await ovRes.json()) as AdminOverview);

    if (jobsRes.ok) {
      const data = (await jobsRes.json()) as {
        supported_formats: SupportedFormat[];
        jobs: IngestionJob[];
      };
      setFormats(data.supported_formats);
      setJobs(data.jobs);
    }

    if (corpRes.ok) {
      setCorpus((await corpRes.json()) as CorpusSnapshot);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      loadAdminData(adminToken).catch(() => {
        setError('Could not load admin telemetry from Core API.');
      });
    }
  }, [adminToken, loadAdminData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Identity Required — Enter a valid administrator email (e.g. admin@sattva.app).');
      return;
    }
    if (!password.trim()) {
      setError('Passphrase Required — Enter your Admin Console passphrase to unlock operations.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      if (!res.ok) {
        setError('Access Denied — Administrator credentials did not match.');
        return;
      }
      const data = (await res.json()) as { access_token: string };
      sessionStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);
      setAdminToken(data.access_token);
      await loadAdminData(data.access_token);
    } catch {
      setError('Uplink Offline — Core API on port 8000 is unreachable.');
    } finally {
      setLoading(false);
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken(null);
    setOverview(null);
  };

  const handleResolveReport = async (reportId: string) => {
    if (!adminToken) return;
    await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/reports/${reportId}?status=resolved`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadAdminData(adminToken);
  };

  const resetCrudForm = () => {
    setEditingId(null);
    setCrudTitle('');
    setCrudSummary('');
    setCrudLanguage('en');
    setCrudAudioUrl('');
    setCrudVideoUrl('');
    setCrudThemes('awareness, meditation');
    setCrudWorkKind('series');
  };

  const handleSaveCrud = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !crudTitle.trim()) return;
    setCrudStatusMsg(null);
    const themes = crudThemes
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const endpoint =
      crudEntity === 'talks'
        ? editingId
          ? `/api/v1/admin/talks/${editingId}`
          : '/api/v1/admin/talks'
        : crudEntity === 'works'
          ? editingId
            ? `/api/v1/admin/works/${editingId}`
            : '/api/v1/admin/works'
          : editingId
            ? `/api/v1/admin/quotes/${editingId}`
            : '/api/v1/admin/quotes';

    const payload =
      crudEntity === 'talks'
        ? {
            title: crudTitle.trim(),
            language: crudLanguage,
            summary: crudSummary.trim() || null,
            audio_url: crudAudioUrl.trim() || null,
            video_url: crudVideoUrl.trim() || null,
            themes,
          }
        : crudEntity === 'works'
          ? {
              title: crudTitle.trim(),
              kind: crudWorkKind,
              language: crudLanguage,
              description: crudSummary.trim() || null,
            }
          : {
              text: crudTitle.trim(),
              language: crudLanguage,
              themes,
              context: crudSummary.trim() || null,
            };

    const res = await fetch(`${webConfig.apiBaseUrl}${endpoint}`, {
      method: editingId ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setCrudStatusMsg(editingId ? 'Updated in Main DB.' : 'Added to Main DB & Search.');
      resetCrudForm();
      await loadAdminData(adminToken);
    } else {
      setCrudStatusMsg('Failed to save record.');
    }
  };

  const handleDeleteCrud = async (entity: 'talks' | 'works' | 'quotes', id: string) => {
    if (!adminToken) return;
    const res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/${entity}/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setCrudStatusMsg('Deleted from Main DB.');
      if (editingId === id) resetCrudForm();
      await loadAdminData(adminToken);
    }
  };

  const handleExpandSeed = async () => {
    if (!adminToken) return;
    const res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/seed/expand`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { works_added: number; talks_added: number };
      setCrudStatusMsg(
        `Seed expanded: +${data.works_added} works, +${data.talks_added} media talks.`
      );
      await loadAdminData(adminToken);
    }
  };

  const openCurator = async (talkId: string) => {
    if (!adminToken) return;
    setCurateTalkId(talkId);
    setCurateLoading(true);
    setCurateMsg(null);
    setCurateData(null);
    try {
      const res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/talks/${talkId}/curate`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const d = await res.json();
        setCurateData(d);
        setSplitTitle(`${d.talk.title} — Part 1`);
        setSplitStartIdx(0);
        setSplitEndIdx(Math.max(0, Math.min(2, d.segments.length - 1)));
      } else {
        setCurateMsg('Could not load talk segments for curation.');
      }
    } finally {
      setCurateLoading(false);
    }
  };

  const handlePromoteQuote = async (segmentId: string, text: string) => {
    if (!adminToken || !curateTalkId || !text.trim()) return;
    setCurateMsg(null);
    const res = await fetch(
      `${webConfig.apiBaseUrl}/api/v1/admin/talks/${curateTalkId}/curate/promote-quote`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: text.trim(), segment_id: segmentId }),
      }
    );
    if (res.ok) {
      const q = await res.json();
      setCurateMsg(`Saved Quote #${q.quote_number} to verified corpus.`);
      setCurateData((prev) =>
        prev ? { ...prev, quotes: [q, ...prev.quotes] } : prev
      );
      await loadAdminData(adminToken);
    } else {
      setCurateMsg('Failed to save quote.');
    }
  };

  const handleSplitTalk = async () => {
    if (!adminToken || !curateTalkId || !splitTitle.trim()) return;
    setSplitBusy(true);
    setCurateMsg(null);
    try {
      const res = await fetch(
        `${webConfig.apiBaseUrl}/api/v1/admin/talks/${curateTalkId}/curate/split`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: splitTitle.trim(),
            start_idx: splitStartIdx,
            end_idx: splitEndIdx,
          }),
        }
      );
      if (res.ok) {
        const part = await res.json();
        setCurateMsg(
          `Created new talk "${part.title}" (${part.segments_created} segments, ${part.duration_sec}s).`
        );
        await loadAdminData(adminToken);
      } else {
        setCurateMsg('Could not split talk — check segment range.');
      }
    } finally {
      setSplitBusy(false);
    }
  };

  useEffect(() => {
    if (!ingesting) return;
    setLiveElapsedSec(0);
    const id = window.setInterval(() => setLiveElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ingesting]);

  const detectLang = (sample: string): string => (/[\u0900-\u097F]/.test(sample) ? 'hi' : 'en');

  const suggestThemes = (sample: string): string => {
    const lower = sample.toLowerCase();
    const hits: string[] = [];
    for (const [kw, tag] of [
      ['love', 'love'],
      ['meditat', 'meditation'],
      ['ध्यान', 'meditation'],
      ['silent', 'silence'],
      ['silence', 'silence'],
      ['time', 'awareness'],
      ['freedom', 'freedom'],
      ['death', 'letting-go'],
      ['courage', 'courage'],
      ['fear', 'fearlessness'],
      ['mind', 'mindfulness'],
      ['joy', 'joy'],
    ]) {
      if (lower.includes(kw) && !hits.includes(tag)) hits.push(tag);
    }
    return hits.length > 0 ? hits.slice(0, 4).join(', ') : 'meditation, awareness, silence';
  };

  const applyFileAutoFill = (file: File) => {
    setSelectedFile(file);
    const ext = file.name.includes('.') ? `.${file.name.split('.').pop()?.toLowerCase()}` : '';
    const cleanStem = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const detectedLang = detectLang(cleanStem);
    const isBook = ['.pdf', '.epub', '.docx'].includes(ext);
    setTalkTitle(cleanStem || 'Uploaded Discourse');
    setLanguage(detectedLang);
    setKind(isBook ? 'book' : 'series');
    setThemesRaw(suggestThemes(cleanStem));
    setSummary(
      `${cleanStem || file.name} (${Math.max(1, Math.round(file.size / 1024))} KB ${ext.replace('.', '').toUpperCase() || 'FILE'})`
    );
    setAutoFilledHint(`Auto-filled metadata from "${file.name}"`);
  };

  const applyTextAutoFill = (raw: string) => {
    setTextContent(raw);
    const trimmed = raw.trim();
    if (!trimmed) return;
    const firstLine = trimmed.split(/\r?\n/).find((l) => l.trim())?.replace(/^#+\s*/, '').trim() || '';
    const cleanTitle = firstLine.slice(0, 72) || 'Text Discourse';
    setTalkTitle((prev) => prev || cleanTitle);
    setLanguage(detectLang(trimmed.slice(0, 500)));
    setKind(trimmed.length > 6000 ? 'book' : 'series');
    setThemesRaw(suggestThemes(trimmed.slice(0, 1200)));
    setSummary((prev) => prev || firstLine.slice(0, 140));
    setAutoFilledHint('Auto-filled metadata from pasted content');
  };

  const applyUrlAutoFill = (raw: string) => {
    setRemoteUrl(raw);
    const trimmed = raw.trim();
    if (!trimmed) return;
    try {
      const u = new URL(trimmed);
      const isYt = u.hostname.includes('youtu');
      if (isYt) setUrlMediaType('youtube');
      else if (/\.(mp3|wav|m4a|ogg)$/i.test(u.pathname)) setUrlMediaType('audio');
      else if (/\.(mp4|webm|mov)$/i.test(u.pathname)) setUrlMediaType('video');
      const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || u.hostname)
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ');
      if (seg && seg !== 'watch') setTalkTitle((prev) => prev || seg.slice(0, 80));
      setSummary((prev) => prev || `Ingested from ${u.hostname}`);
      setAutoFilledHint(`Auto-filled from URL (${u.hostname})`);
    } catch {
      // Ignore partial URL while typing
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) applyFileAutoFill(file);
  };

  const handleIngestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setIngesting(true);
    setIngestError(null);
    setIngestResult(null);
    setTtsStatusMsg(null);
    setConsoleOpen(true);
    setLiveSteps([
      {
        stage: 'init',
        status: 'running',
        message: 'Connecting to Sattva Ingestion Pipeline...',
      },
    ]);

    const themes = themesRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      let res: Response;
      if (ingestMode === 'file') {
        if (!selectedFile) {
          setIngestError('Please choose or drop a file to ingest.');
          setIngesting(false);
          return;
        }
        const form = new FormData();
        form.append('file', selectedFile);
        form.append('work_title', workTitle);
        form.append('talk_title', talkTitle);
        form.append('language', language);
        form.append('kind', kind);
        form.append('themes', themesRaw);
        form.append('extract_quotes', String(extractQuotes));
        form.append('summary', summary);
        form.append('storage_target', storageTarget);

        res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/ingest/file?stream=true`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
          body: form,
        });
      } else if (ingestMode === 'text') {
        if (!textContent.trim()) {
          setIngestError('Please paste text, JSON, CSV, SRT, or HTML content.');
          setIngesting(false);
          return;
        }
        res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/ingest/text?stream=true`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: textContent,
            format: textFormat,
            work_title: workTitle,
            talk_title: talkTitle,
            language,
            kind,
            themes,
            extract_quotes: extractQuotes,
            summary: summary || null,
          }),
        });
      } else {
        if (!remoteUrl.trim()) {
          setIngestError('Please enter a valid URL, YouTube link, or media stream URL.');
          setIngesting(false);
          return;
        }
        res = await fetch(`${webConfig.apiBaseUrl}/api/v1/admin/ingest/url?stream=true`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            url: remoteUrl.trim(),
            media_type: urlMediaType,
            work_title: workTitle,
            talk_title: talkTitle,
            language,
            kind,
            themes,
            extract_quotes: extractQuotes,
            transcript_override: transcriptOverride,
            summary: summary || null,
          }),
        });
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || errBody.message || `Ingestion failed (${res.status})`);
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let completedJob: IngestionJob | null = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            let ev = 'message';
            let dataRaw = '';
            for (const line of frame.split('\n')) {
              if (line.startsWith('event:')) ev = line.slice(6).trim();
              if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
            }
            if (!dataRaw) continue;
            const parsed = JSON.parse(dataRaw);
            if (ev === 'step') {
              const st = parsed as PipelineStep;
              setLiveSteps((prev) => {
                const cleaned = prev.filter((x) => x.stage !== 'init');
                const idx = cleaned.findIndex((x) => x.stage === st.stage);
                if (idx >= 0) {
                  const next = [...cleaned];
                  next[idx] = st;
                  return next;
                }
                return [...cleaned, st];
              });
            } else if (ev === 'complete') {
              completedJob = parsed as IngestionJob;
              setIngestResult(completedJob);
              if (completedJob.pipeline_steps?.length) {
                setLiveSteps(completedJob.pipeline_steps);
              }
            } else if (ev === 'error') {
              throw new Error(parsed.detail || 'Ingestion pipeline error');
            }
          }
        }
        if (completedJob) {
          await loadAdminData(adminToken);
        }
      } else {
        const job = (await res.json()) as IngestionJob;
        setIngestResult(job);
        if (job.pipeline_steps) setLiveSteps(job.pipeline_steps);
        await loadAdminData(adminToken);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ingestion failed.';
      setIngestError(msg);
      setLiveSteps((prev) => [...prev, { stage: 'error', status: 'error', message: msg }]);
    } finally {
      setIngesting(false);
    }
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

          <p className="mt-3 text-xs text-[var(--sattva-text-muted)]">
            Sign in to access System Telemetry, Universal Content Ingestion, and Admin Settings.
          </p>

          <AnimatePresence>
            {error && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent px-4 py-3 text-xs text-amber-100 shadow-lg shadow-amber-500/10 backdrop-blur-md"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" />
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                    Security Gate
                  </p>
                  <p className="mt-0.5 leading-relaxed">{error}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form noValidate onSubmit={handleLogin} className="mt-6 space-y-4">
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
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="sattva-eyebrow text-azure-300">Operations · Ingestion · Settings</span>
          <h1 className="mt-1 font-display text-3xl font-semibold italic md:text-4xl">
            Admin Studio
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
              overview.infrastructure.tts_online
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
            }`}
            title={
              overview.infrastructure.tts_endpoint
                ? `Kokoro endpoint: ${overview.infrastructure.tts_endpoint}`
                : 'Kokoro TTS sidecar offline'
            }
          >
            <Headphones className="size-3.5" />
            {overview.infrastructure.tts_online
              ? `Kokoro-82M Online · ${overview.infrastructure.tts_cached_files ?? 0} cached`
              : 'Kokoro Offline (Browser Voice)'}
          </span>
          <button
            type="button"
            onClick={() => adminToken && loadAdminData(adminToken)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-3.5 py-2 text-xs font-semibold hover:border-azure-300"
          >
            <RefreshCw className="size-3.5 text-azure-300" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold hover:border-azure-300"
          >
            <Lock className="size-3.5 text-azure-300" />
            Lock Console
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--sattva-border-subtle)] pb-3">
        {ADMIN_TABS.map(({ id, path, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(path)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-azure-500 text-white shadow-sm shadow-azure-500/25'
                  : 'border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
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
              <p className="mt-2 font-serif text-xl font-semibold">
                {overview.infrastructure.redis}
              </p>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                OAuth Enabled: {overview.infrastructure.oauth_enabled ? 'Yes' : 'No'}
              </p>
            </SpotlightCard>

            <SpotlightCard className="p-6">
              <div className="flex items-center gap-3">
                <Headphones className="size-5 text-azure-300" />
                <h2 className="sattva-eyebrow text-azure-300">Kokoro / Torch / Whisper</h2>
              </div>
              <p className="mt-2 font-serif text-xl font-semibold">
                {overview.infrastructure.tts_online ? 'Online (:8002)' : 'Offline (Fallback)'}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--sattva-text-muted)]">
                kokoro {overview.infrastructure.tts_kokoro_version ?? '—'} · torch{' '}
                {overview.infrastructure.tts_torch_version ?? '—'} · whisper{' '}
                {overview.infrastructure.tts_whisper_version ?? '—'} ({overview.infrastructure.tts_device ?? 'cpu'})
              </p>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                {overview.infrastructure.tts_cached_files ?? 0} cached WAV(s) ·{' '}
                {overview.infrastructure.tts_upload_to_s3 ? 'S3 sync on' : 'Local cache'}
              </p>
            </SpotlightCard>
          </div>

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

          <div className="grid gap-4 md:grid-cols-2">
            <SpotlightCard className="flex items-center justify-between gap-4 p-6">
              <div>
                <span className="sattva-eyebrow text-azure-300">Multi-Format Pipeline</span>
                <h3 className="mt-1 font-serif text-lg font-semibold">
                  Universal Content Ingestion
                </h3>
                <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                  Upload PDF, EPUB, DOCX, TXT, MD, JSON, CSV, SRT, MP3, MP4, or ingest URLs &amp;
                  YouTube talks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin/ingest')}
                className="shrink-0 rounded-full bg-azure-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Open Studio
              </button>
            </SpotlightCard>

            <SpotlightCard className="flex items-center justify-between gap-4 p-6">
              <div>
                <span className="sattva-eyebrow text-azure-300">System Configuration</span>
                <h3 className="mt-1 font-serif text-lg font-semibold">Admin Settings</h3>
                <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                  Inspect runtime flags, DB &amp; Redis engines, rate limits, and admin session.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin/settings')}
                className="shrink-0 rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold hover:border-azure-300"
              >
                View Settings
              </button>
            </SpotlightCard>
          </div>
        </div>
      )}

      {/* TAB 2: UNIVERSAL INPUT & INGESTION STUDIO */}
      {activeTab === 'ingest' && (
        <div className="space-y-6">
          {/* Supported Formats Strip */}
          <SpotlightCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="sattva-eyebrow text-azure-300">
                Supported Formats ({formats.length || 12} Pipelines Active)
              </span>
              <span className="text-[11px] text-[var(--sattva-text-muted)]">
                Auto-segments prose into 180-word chunks &amp; archives source files to S3
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(formats.length > 0
                ? formats
                : [
                    { id: 'txt', label: 'Plain Text', extensions: '.txt', category: 'document' },
                    { id: 'md', label: 'Markdown', extensions: '.md', category: 'document' },
                    { id: 'json', label: 'JSON / JSONL', extensions: '.json, .jsonl', category: 'structured' },
                    { id: 'csv', label: 'CSV / TSV', extensions: '.csv, .tsv', category: 'structured' },
                    { id: 'srt', label: 'SRT / VTT', extensions: '.srt, .vtt', category: 'transcript' },
                    { id: 'html', label: 'HTML', extensions: '.html', category: 'document' },
                    { id: 'docx', label: 'DOCX', extensions: '.docx', category: 'document' },
                    { id: 'epub', label: 'EPUB', extensions: '.epub', category: 'document' },
                    { id: 'pdf', label: 'PDF', extensions: '.pdf', category: 'document' },
                    { id: 'audio', label: 'Audio', extensions: '.mp3, .wav, .m4a', category: 'media' },
                    { id: 'video', label: 'Video', extensions: '.mp4, .webm', category: 'media' },
                    { id: 'url', label: 'URL / YouTube', extensions: 'https://', category: 'remote' },
                  ]
              ).map((fmt) => (
                <span
                  key={fmt.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-1 text-[11px]"
                >
                  <span className="font-semibold text-azure-300">{fmt.label}</span>
                  <span className="font-mono text-[10px] text-[var(--sattva-text-muted)]">
                    {fmt.extensions}
                  </span>
                </span>
              ))}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            {/* Mode Switcher */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIngestMode('file')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  ingestMode === 'file'
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
                }`}
              >
                <FileUp className="size-3.5" />
                File Upload (All Formats)
              </button>
              <button
                type="button"
                onClick={() => setIngestMode('text')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  ingestMode === 'text'
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
                }`}
              >
                <FileCode2 className="size-3.5" />
                Paste Text / JSON / CSV / SRT
              </button>
              <button
                type="button"
                onClick={() => setIngestMode('url')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  ingestMode === 'url'
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
                }`}
              >
                <Link2 className="size-3.5" />
                URL / YouTube / Audio &amp; Video Stream
              </button>
            </div>

            <form noValidate onSubmit={handleIngestSubmit} className="mt-6 space-y-5">
              {/* Input Source Area */}
              {ingestMode === 'file' && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                    dragActive
                      ? 'border-azure-400 bg-azure-500/10'
                      : 'border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/60'
                  }`}
                >
                  <UploadCloud className="size-10 text-azure-300" />
                  <p className="mt-3 text-sm font-semibold">
                    {selectedFile
                      ? `Selected: ${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                      : 'Drag & drop any file here, or click to browse'}
                  </p>
                  <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                    .txt, .md, .json, .jsonl, .csv, .tsv, .srt, .vtt, .html, .docx, .epub, .pdf,
                    .mp3, .wav, .m4a, .mp4, .webm
                  </p>
                  <label className="mt-4 cursor-pointer rounded-full border border-azure-400/50 bg-azure-500/15 px-4 py-2 text-xs font-semibold text-azure-200 hover:bg-azure-500/25">
                    Choose File
                    <input
                      type="file"
                      className="hidden"
                      accept=".txt,.md,.markdown,.json,.jsonl,.csv,.tsv,.srt,.vtt,.html,.htm,.docx,.epub,.pdf,.mp3,.wav,.m4a,.ogg,.aac,.flac,.mp4,.webm,.mov"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        if (f) applyFileAutoFill(f);
                        else setSelectedFile(null);
                      }}
                    />
                  </label>
                </div>
              )}

              {ingestMode === 'text' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="text-xs font-medium text-[var(--sattva-text-secondary)]">
                      Input Format
                      <select
                        value={textFormat}
                        onChange={(e) => setTextFormat(e.target.value as typeof textFormat)}
                        className="ml-2 rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-2.5 py-1.5 text-xs focus:border-azure-500 focus:outline-none"
                      >
                        <option value="txt">Plain Text (.txt)</option>
                        <option value="md">Markdown (.md)</option>
                        <option value="json">Structured JSON (.json)</option>
                        <option value="jsonl">JSON Lines (.jsonl)</option>
                        <option value="csv">CSV Rows (.csv)</option>
                        <option value="tsv">TSV Rows (.tsv)</option>
                        <option value="srt">SRT Subtitles (.srt)</option>
                        <option value="vtt">WebVTT (.vtt)</option>
                        <option value="html">HTML Article (.html)</option>
                      </select>
                    </label>
                  </div>
                  <textarea
                    rows={8}
                    value={textContent}
                    onChange={(e) => applyTextAutoFill(e.target.value)}
                    placeholder="Paste discourse transcript, Markdown chapter, JSON quote array, CSV rows, or SRT subtitles..."
                    className="w-full rounded-2xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] p-4 font-mono text-xs focus:border-azure-500 focus:outline-none"
                  />
                </div>
              )}

              {ingestMode === 'url' && (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <label className="block text-xs font-medium text-[var(--sattva-text-secondary)] md:col-span-2">
                      Source URL (Web Page, JSON, SRT, YouTube, or MP3/MP4 Stream)
                      <div className="relative mt-1.5">
                        <Globe className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-azure-300" />
                        <input
                          type="url"
                          value={remoteUrl}
                          onChange={(e) => applyUrlAutoFill(e.target.value)}
                          placeholder="https://www.youtube.com/watch?v=... or https://example.com/talk.mp3"
                          className="w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] py-2.5 pl-10 pr-3 text-sm focus:border-azure-500 focus:outline-none"
                        />
                      </div>
                    </label>
                    <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                      Media / Source Type
                      <select
                        value={urlMediaType}
                        onChange={(e) => setUrlMediaType(e.target.value as typeof urlMediaType)}
                        className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2.5 text-sm focus:border-azure-500 focus:outline-none"
                      >
                        <option value="article">Web Article / HTML / Text</option>
                        <option value="youtube">YouTube Discourse</option>
                        <option value="audio">Audio Stream (MP3 / OGG)</option>
                        <option value="video">Video Stream (MP4 / WebM)</option>
                        <option value="json">Remote JSON Feed</option>
                        <option value="srt">Remote SRT / VTT</option>
                      </select>
                    </label>
                  </div>

                  {(urlMediaType === 'youtube' ||
                    urlMediaType === 'audio' ||
                    urlMediaType === 'video') && (
                    <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                      Optional Transcript (auto-chunked &amp; indexed with the media link)
                      <textarea
                        rows={4}
                        value={transcriptOverride}
                        onChange={(e) => setTranscriptOverride(e.target.value)}
                        placeholder="Paste transcript for this audio/video/YouTube discourse (optional)..."
                        className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] p-3 text-xs focus:border-azure-500 focus:outline-none"
                      />
                    </label>
                  )}
                </div>
              )}

              {autoFilledHint && (
                <div className="flex items-center justify-between rounded-xl border border-azure-400/30 bg-azure-500/10 px-3 py-1.5 text-[11px] text-azure-200">
                  <span>✨ {autoFilledHint} — you can adjust any field below.</span>
                  <button
                    type="button"
                    onClick={() => setAutoFilledHint(null)}
                    className="text-azure-300 hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Target Metadata */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Target Work / Book / Series
                  <input
                    type="text"
                    list="sattva-existing-works"
                    value={workTitle}
                    onChange={(e) => setWorkTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  />
                  <datalist id="sattva-existing-works">
                    <option value="Sattva Ingested Collection" />
                    {(corpus?.works ?? []).map((w) => (
                      <option key={w.id} value={w.title} />
                    ))}
                  </datalist>
                </label>

                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Talk / Chapter Title
                  <input
                    type="text"
                    value={talkTitle}
                    onChange={(e) => setTalkTitle(e.target.value)}
                    placeholder="Auto-derived if blank"
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Language
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  >
                    <option value="en">English (en)</option>
                    <option value="hi">Hindi (hi)</option>
                    <option value="es">Spanish (es)</option>
                    <option value="fr">French (fr)</option>
                    <option value="de">German (de)</option>
                    <option value="ja">Japanese (ja)</option>
                    <option value="pt">Portuguese (pt)</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Work Kind
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as typeof kind)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  >
                    <option value="series">Talk Series</option>
                    <option value="book">Book Compilation</option>
                    <option value="qa_book">Q&amp;A Volume</option>
                  </select>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Themes (comma-separated)
                  <input
                    type="text"
                    value={themesRaw}
                    onChange={(e) => setThemesRaw(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Summary / Editorial Note (optional)
                  <input
                    type="text"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Brief description of this discourse or upload"
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--sattva-text-secondary)]">
                    <input
                      type="checkbox"
                      checked={extractQuotes}
                      onChange={(e) => setExtractQuotes(e.target.checked)}
                      className="size-4 rounded border-[var(--sattva-border-subtle)] accent-azure-500"
                    />
                    <Sparkles className="size-3.5 text-azure-300" />
                    Auto-extract Quotes
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--sattva-text-secondary)]">
                    <span>Storage:</span>
                    <select
                      value={storageTarget}
                      onChange={(e) =>
                        setStorageTarget(e.target.value as 'auto' | 'hostasia' | 'minio' | 'local')
                      }
                      className="rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-2.5 py-1.5 text-xs focus:border-azure-500 focus:outline-none"
                    >
                      {overview.infrastructure.hostasia_configured ? (
                        <option value="auto">
                          Cloud S3 (HostAsia · {overview.infrastructure.hostasia_bucket || 'sattva'}) — Recommended
                        </option>
                      ) : overview.infrastructure.minio_configured ? (
                        <option value="auto">
                          Cloud S3 (MinIO · {overview.infrastructure.minio_bucket || 'sattva-media'}) — Recommended
                        </option>
                      ) : null}
                      <option value="local">Local Server Disk (/uploads/media) — Offline / Dev</option>
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={ingesting}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-azure-500/25 disabled:opacity-50"
                >
                  <UploadCloud className="size-4" />
                  {ingesting ? `Running (${liveElapsedSec}s)…` : 'Run Ingestion Pipeline'}
                </button>
              </div>
              <p className="text-[11px] text-[var(--sattva-text-muted)]">
                Storage guide: Use <strong>Cloud S3</strong> for production/persistent files (automatically streamed via SigV4 proxy); choose <strong>Local Server Disk</strong> only for offline testing.
              </p>
            </form>

            {/* Live Collapsible Verbose Pipeline Console */}
            {(ingesting || liveSteps.length > 0) && (() => {
              const expectedStages =
                ingestMode === 'file' && selectedFile && /\.(mp3|wav|m4a|ogg|aac|flac|mp4|webm|mov)$/i.test(selectedFile.name)
                  ? ['validate', 'storage_upload', 'transcription', 'quote_extraction', 'db_persist']
                  : ingestMode === 'file'
                    ? ['validate', 'storage_upload', 'segmentation', 'quote_extraction', 'tts_readiness']
                    : ['validate', 'segmentation', 'quote_extraction', 'tts_readiness'];
              const seen = new Set(liveSteps.map((s) => s.stage));
              const upcomingStages = ingesting
                ? expectedStages.filter((st) => !seen.has(st))
                : [];
              const doneCount = liveSteps.filter((s) => s.status === 'ok' || s.status === 'skipped').length;
              const activeStep = liveSteps.find((s) => s.status === 'running');
              const pctMatch = activeStep?.message.match(/(\d{1,3})%/);
              const activePct = pctMatch ? Math.min(100, Number(pctMatch[1])) : null;

              return (
                <div className="mt-5 overflow-hidden rounded-2xl border border-emerald-400/35 bg-[var(--sattva-bg-base)]/95 shadow-lg shadow-emerald-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sattva-border-subtle)] bg-emerald-500/10 px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`size-2.5 rounded-full ${
                          ingesting
                            ? 'animate-pulse bg-emerald-400'
                            : ingestError
                              ? 'bg-red-400'
                              : 'bg-emerald-400'
                        }`}
                      />
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                        {ingesting
                          ? `Pipeline Running · ${liveElapsedSec}s`
                          : ingestError
                            ? 'Pipeline Failed'
                            : 'Pipeline Completed'}
                      </span>
                      {ingesting && (
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          <span className="size-1.5 animate-bounce rounded-full bg-emerald-300 [animation-delay:0ms]" />
                          <span className="size-1.5 animate-bounce rounded-full bg-emerald-300 [animation-delay:150ms]" />
                          <span className="size-1.5 animate-bounce rounded-full bg-emerald-300 [animation-delay:300ms]" />
                        </span>
                      )}
                      <span className="rounded-full bg-[var(--sattva-bg-surface)] px-2 py-0.5 font-mono text-[10px] text-emerald-200/80">
                        {doneCount} done · {activeStep ? '1 active' : '0 active'} · {upcomingStages.length} pending
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConsoleOpen((o) => !o)}
                      className="rounded-full border border-emerald-400/30 px-3 py-0.5 font-mono text-[10px] font-semibold text-emerald-200 hover:border-emerald-300"
                    >
                      {consoleOpen ? 'Collapse Console' : 'Expand Console'}
                    </button>
                  </div>

                  {activeStep && activePct !== null && (
                    <div className="h-1.5 w-full bg-emerald-950/60">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-300 transition-all duration-300"
                        style={{ width: `${Math.max(4, activePct)}%` }}
                      />
                    </div>
                  )}

                  {consoleOpen && (
                    <div className="space-y-3 p-4 font-mono text-[11px]">
                      {liveSteps.map((st, idx) => {
                        const isRunning = st.status === 'running';
                        return (
                          <div
                            key={`${st.stage}-${idx}`}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 transition ${
                              isRunning
                                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-50 shadow-sm shadow-emerald-500/10'
                                : st.status === 'ok'
                                  ? 'border-emerald-500/20 bg-emerald-500/5'
                                  : st.status === 'error'
                                    ? 'border-red-400/30 bg-red-500/10'
                                    : 'border-transparent bg-[var(--sattva-bg-surface)]/40'
                            }`}
                          >
                            <span
                              className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                st.status === 'ok'
                                  ? 'bg-emerald-500/25 text-emerald-300'
                                  : isRunning
                                    ? 'bg-emerald-400/30 text-emerald-100'
                                    : st.status === 'pending'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : st.status === 'error'
                                        ? 'bg-red-500/20 text-red-300'
                                        : 'bg-slate-500/20 text-slate-300'
                              }`}
                            >
                              {isRunning ? 'active' : st.status === 'ok' ? 'done' : st.status}
                            </span>
                            <span
                              className={`shrink-0 font-semibold ${
                                isRunning ? 'text-emerald-200' : 'text-azure-300'
                              }`}
                            >
                              [{st.stage}]
                            </span>
                            <span className="flex-1 leading-relaxed text-[var(--sattva-text-secondary)]">
                              {st.message}
                              {isRunning && (
                                <span className="ml-1.5 inline-flex items-center gap-0.5 align-middle">
                                  <span className="size-1 animate-bounce rounded-full bg-emerald-300 [animation-delay:0ms]" />
                                  <span className="size-1 animate-bounce rounded-full bg-emerald-300 [animation-delay:150ms]" />
                                  <span className="size-1 animate-bounce rounded-full bg-emerald-300 [animation-delay:300ms]" />
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}

                      {upcomingStages.length > 0 && (
                        <div className="border-t border-[var(--sattva-border-subtle)] pt-2">
                          <p className="mb-1.5 text-[9px] font-bold uppercase tracking-wider text-[var(--sattva-text-muted)]">
                            Still Pending
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {upcomingStages.map((stage) => (
                              <span
                                key={stage}
                                className="rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)]/40 px-2.5 py-0.5 text-[10px] text-[var(--sattva-text-muted)]"
                              >
                                ○ {stage}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {ingestError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-200"
              >
                {ingestError}
              </div>
            )}

            {ingestResult && (
              <div className="mt-4 space-y-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-emerald-300">
                      Ingested ({ingestResult.format.toUpperCase()}):
                    </span>{' '}
                    {ingestResult.talks_created} talk(s), {ingestResult.segments_created} segment(s),{' '}
                    {ingestResult.quotes_created} quote(s).
                    {ingestResult.note && (
                      <p className="mt-0.5 text-[11px] text-[var(--sattva-text-muted)]">
                        {ingestResult.note}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ingestResult.talk_id &&
                      (ingestResult.format === 'audio' || ingestResult.format === 'video') && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!ingestResult.talk_id) return;
                            const [talkDetail, segs] = await Promise.all([
                              sattvaApi.getTalkDetail(ingestResult.talk_id),
                              sattvaApi.getTalkSegments(ingestResult.talk_id),
                            ]);
                            playTalk(talkDetail, segs, 0);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-1.5 font-semibold text-white shadow-sm shadow-emerald-500/25"
                        >
                          <Play className="size-3.5 fill-white" />
                          Listen Now
                        </button>
                      )}
                    {ingestResult.talk_id &&
                      ingestResult.format !== 'audio' &&
                      ingestResult.format !== 'video' && (
                        <button
                          type="button"
                          disabled={ttsGeneratingForId === ingestResult.talk_id}
                          onClick={async () => {
                            if (!adminToken || !ingestResult.talk_id) return;
                            const tid = ingestResult.talk_id;
                            setTtsGeneratingForId(tid);
                            setTtsStatusMsg('Synthesizing Segment 1 with Kokoro-82M (usually 15–25s)…');
                            try {
                              const r = await fetch(
                                `${webConfig.apiBaseUrl}/api/v1/admin/talks/${tid}/tts/generate?segment_idx=0`,
                                {
                                  method: 'POST',
                                  headers: { Authorization: `Bearer ${adminToken}` },
                                }
                              );
                              if (!r.ok) {
                                const errData = await r.json().catch(() => ({}));
                                setTtsStatusMsg(
                                  `Kokoro error (${r.status}): ${errData.detail || 'TTS sidecar unavailable (:8002).'}`
                                );
                                return;
                              }
                              const d = (await r.json()) as { size_bytes: number };
                              setTtsStatusMsg(
                                `Kokoro HD ready (${Math.round(d.size_bytes / 1024)} KB WAV) — starting playback…`
                              );
                              setLiveSteps((prev) =>
                                prev.map((st) =>
                                  st.stage === 'tts_readiness'
                                    ? {
                                        ...st,
                                        status: 'ok',
                                        message: `Kokoro-82M WAV ready (${Math.round(d.size_bytes / 1024)} KB) and playing.`,
                                      }
                                    : st
                                )
                              );
                              setIngestResult((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      pipeline_steps: prev.pipeline_steps?.map((st) =>
                                        st.stage === 'tts_readiness'
                                          ? {
                                              ...st,
                                              status: 'ok',
                                              message: `Kokoro-82M WAV ready (${Math.round(d.size_bytes / 1024)} KB) and playing.`,
                                            }
                                          : st
                                      ),
                                    }
                                  : prev
                              );
                              const [talkDetail, segs] = await Promise.all([
                                sattvaApi.getTalkDetail(tid),
                                sattvaApi.getTalkSegments(tid),
                              ]);
                              playTalk(talkDetail, segs, 0);
                              await loadAdminData(adminToken);
                            } catch (err) {
                              setTtsStatusMsg(
                                `Kokoro request failed: ${err instanceof Error ? err.message : 'Network/timeout error'}`
                              );
                            } finally {
                              setTtsGeneratingForId(null);
                            }
                          }}
                          title="Synthesize Segment 1 via Kokoro-82M and start playing immediately"
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-1.5 font-semibold text-white shadow-sm shadow-emerald-500/25 disabled:opacity-50"
                        >
                          <Play className="size-3.5 fill-white" />
                          {ttsGeneratingForId === ingestResult.talk_id
                            ? 'Synthesizing Kokoro…'
                            : 'Generate & Play Kokoro HD'}
                        </button>
                      )}
                    {ingestResult.talk_id && (
                      <button
                        type="button"
                        onClick={() => ingestResult.talk_id && openCurator(ingestResult.talk_id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-4 py-1.5 font-semibold text-emerald-100 hover:bg-emerald-500/25"
                      >
                        <Sparkles className="size-3.5" />
                        Split &amp; Curate Quotes
                      </button>
                    )}
                    {ingestResult.talk_id && (
                      <Link
                        to={`/talk/${ingestResult.talk_id}`}
                        title="Open the newly created talk page with full transcript, chapters, and player"
                        className="inline-flex items-center gap-1.5 rounded-full bg-azure-500 px-4 py-1.5 font-semibold text-white shadow-sm shadow-azure-500/25 hover:bg-azure-400"
                      >
                        <Headphones className="size-3.5" />
                        View Discourse &amp; Transcript
                      </Link>
                    )}
                    <Link
                      to={`/work/${ingestResult.work_slug}`}
                      title="Open the parent Series / Book collection containing this discourse and extracted quotes"
                      className="inline-flex items-center gap-1.5 rounded-full border border-azure-400/50 bg-azure-500/15 px-4 py-1.5 font-semibold text-azure-200 hover:bg-azure-500/25"
                    >
                      <Layers className="size-3.5" />
                      View Series / Book
                    </Link>
                  </div>
                </div>

                {ttsStatusMsg && (
                  <p className="font-mono text-[11px] text-emerald-200">{ttsStatusMsg}</p>
                )}
              </div>
            )}
          </SpotlightCard>

          {/* Ingestion Job History */}
          <SpotlightCard className="p-6">
            <h2 className="sattva-eyebrow mb-4 text-azure-300">
              Recent Ingestion Jobs ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <p className="text-sm text-[var(--sattva-text-muted)]">
                No ingestion jobs run yet. Upload a file, paste content, or link a URL above.
              </p>
            ) : (
              <div className="space-y-2.5">
                {jobs.map((job) => {
                  const isOpen = expandedJobId === job.id;
                  return (
                    <div
                      key={job.id}
                      className="rounded-xl border border-[var(--sattva-border-subtle)] p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-azure-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-azure-300">
                              {job.format}
                            </span>
                            <span className="font-semibold">{job.label}</span>
                          </div>
                          <p className="mt-1 text-[var(--sattva-text-muted)]">
                            {job.talks_created} talks · {job.segments_created} segments ·{' '}
                            {job.quotes_created} quotes {job.note ? `· ${job.note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {job.pipeline_steps && job.pipeline_steps.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedJobId(isOpen ? null : job.id)}
                              className="rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 font-semibold text-azure-300 hover:border-azure-300"
                            >
                              {isOpen ? 'Hide Log' : 'View Log'}
                            </button>
                          )}
                          {job.talk_id && (
                            <Link
                              to={`/talk/${job.talk_id}`}
                              className="rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 font-semibold hover:border-azure-300"
                            >
                              Inspect
                            </Link>
                          )}
                        </div>
                      </div>
                      {isOpen && job.pipeline_steps && (
                        <ul className="mt-3 space-y-1 rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/70 p-2.5 font-mono text-[11px]">
                          {job.pipeline_steps.map((st, idx) => (
                            <li key={`${st.stage}-${idx}`} className="flex items-start gap-2">
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                  st.status === 'ok'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : st.status === 'pending'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-slate-500/20 text-slate-300'
                                }`}
                              >
                                {st.status}
                              </span>
                              <span className="shrink-0 text-azure-300">[{st.stage}]</span>
                              <span className="text-[var(--sattva-text-secondary)]">
                                {st.message}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SpotlightCard>
        </div>
      )}

      {/* TAB 3: CORPUS & QUOTES CRUD MANAGER */}
      {activeTab === 'corpus' && corpus && (
        <div className="space-y-6">
          <SpotlightCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="sattva-eyebrow text-azure-300">Main DB Content Manager</span>
                <h2 className="mt-1 font-serif text-xl font-semibold">
                  {editingId ? 'Edit Record' : 'Add / Edit / Delete Corpus & Media'}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['talks', 'works', 'quotes'] as const).map((ent) => (
                  <button
                    key={ent}
                    type="button"
                    onClick={() => {
                      setCrudEntity(ent);
                      resetCrudForm();
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                      crudEntity === ent
                        ? 'bg-azure-500 text-white'
                        : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)]'
                    }`}
                  >
                    {ent}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleExpandSeed}
                  className="inline-flex items-center gap-1.5 rounded-full border border-azure-400/40 bg-azure-500/15 px-3.5 py-1.5 text-xs font-semibold text-azure-200 hover:bg-azure-500/25"
                >
                  <Sparkles className="size-3.5" />
                  Expand Seed Media
                </button>
              </div>
            </div>

            {crudStatusMsg && (
              <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
                {crudStatusMsg}
              </div>
            )}

            <form noValidate onSubmit={handleSaveCrud} className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="block text-xs font-medium text-[var(--sattva-text-secondary)] md:col-span-2">
                {crudEntity === 'quotes' ? 'Quote Text' : 'Title'}
                <input
                  type="text"
                  required
                  value={crudTitle}
                  onChange={(e) => setCrudTitle(e.target.value)}
                  placeholder={
                    crudEntity === 'quotes'
                      ? 'Enter Osho quote text...'
                      : 'Enter title (searchable immediately)...'
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                Language
                <select
                  value={crudLanguage}
                  onChange={(e) => setCrudLanguage(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="es">Spanish (es)</option>
                  <option value="fr">French (fr)</option>
                  <option value="de">German (de)</option>
                  <option value="ja">Japanese (ja)</option>
                  <option value="pt">Portuguese (pt)</option>
                </select>
              </label>

              {crudEntity === 'works' ? (
                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Work Kind
                  <select
                    value={crudWorkKind}
                    onChange={(e) => setCrudWorkKind(e.target.value as typeof crudWorkKind)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  >
                    <option value="series">Series</option>
                    <option value="book">Book</option>
                    <option value="qa_book">Q&amp;A Volume</option>
                  </select>
                </label>
              ) : (
                <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                  Themes (comma-separated)
                  <input
                    type="text"
                    value={crudThemes}
                    onChange={(e) => setCrudThemes(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                  />
                </label>
              )}

              {crudEntity === 'talks' && (
                <>
                  <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                    Audio Stream URL (MP3 / MinIO / Local)
                    <input
                      type="text"
                      value={crudAudioUrl}
                      onChange={(e) => setCrudAudioUrl(e.target.value)}
                      placeholder="https://... or /uploads/media/..."
                      className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[var(--sattva-text-secondary)]">
                    Video / Short URL (MP4 / YouTube)
                    <input
                      type="text"
                      value={crudVideoUrl}
                      onChange={(e) => setCrudVideoUrl(e.target.value)}
                      placeholder="https://... or /uploads/media/..."
                      className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                    />
                  </label>
                </>
              )}

              <label className="block text-xs font-medium text-[var(--sattva-text-secondary)] md:col-span-2">
                {crudEntity === 'quotes' ? 'Context Note' : 'Summary / Description'}
                <input
                  type="text"
                  value={crudSummary}
                  onChange={(e) => setCrudSummary(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-sm focus:border-azure-500 focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap gap-2 md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-azure-500 px-5 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="size-3.5" />
                  {editingId ? 'Save Changes' : `Add ${crudEntity.slice(0, -1)}`}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetCrudForm}
                    className="rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </SpotlightCard>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Talks List */}
            <SpotlightCard className="p-6">
              <h2 className="sattva-eyebrow mb-4 text-azure-300">
                Talks &amp; Media ({corpus.talks.length})
              </h2>
              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {corpus.talks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--sattva-border-subtle)] p-3 text-xs"
                  >
                    <Link to={`/talk/${t.id}`} className="min-w-0 flex-1 hover:text-azure-300">
                      <p className="truncate font-semibold">{t.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[var(--sattva-text-muted)]">
                        <span>{t.language.toUpperCase()}</span>
                        {t.audio_url && <Headphones className="size-3 text-azure-300" />}
                        {t.video_url && <Film className="size-3 text-azure-300" />}
                      </p>
                    </Link>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        title="Split talk into parts & curate quotes"
                        aria-label={`Split and curate quotes for ${t.title}`}
                        onClick={() => openCurator(t.id)}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-emerald-500/15 hover:text-emerald-300"
                      >
                        <Sparkles className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${t.title}`}
                        onClick={() => {
                          setCrudEntity('talks');
                          setEditingId(t.id);
                          setCrudTitle(t.title);
                          setCrudLanguage(t.language);
                          setCrudSummary(t.summary || '');
                          setCrudAudioUrl(t.audio_url || '');
                          setCrudVideoUrl(t.video_url || '');
                          setCrudThemes((t.themes || []).join(', '));
                        }}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-azure-500/15 hover:text-azure-300"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${t.title}`}
                        onClick={() => handleDeleteCrud('talks', t.id)}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Works List */}
            <SpotlightCard className="p-6">
              <h2 className="sattva-eyebrow mb-4 text-azure-300">
                Works &amp; Books ({corpus.works.length})
              </h2>
              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {corpus.works.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--sattva-border-subtle)] p-3 text-xs"
                  >
                    <Link to={`/work/${w.slug}`} className="min-w-0 flex-1 hover:text-azure-300">
                      <p className="truncate font-semibold">{w.title}</p>
                      <p className="mt-0.5 text-[var(--sattva-text-muted)]">
                        {w.kind} · {w.language.toUpperCase()}
                      </p>
                    </Link>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${w.title}`}
                        onClick={() => {
                          setCrudEntity('works');
                          setEditingId(w.id);
                          setCrudTitle(w.title);
                          setCrudLanguage(w.language);
                          setCrudWorkKind(w.kind);
                          setCrudSummary(w.description || '');
                        }}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-azure-500/15 hover:text-azure-300"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${w.title}`}
                        onClick={() => handleDeleteCrud('works', w.id)}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Quotes List */}
            <SpotlightCard className="p-6">
              <h2 className="sattva-eyebrow mb-4 text-azure-300">
                Quotes ({corpus.quotes.length})
              </h2>
              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {corpus.quotes.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--sattva-border-subtle)] p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 italic">“{q.text}”</p>
                      <p className="mt-0.5 text-[var(--sattva-text-muted)]">
                        #{q.quote_number ?? '—'} · {(q.language || 'en').toUpperCase()}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        aria-label="Edit quote"
                        onClick={() => {
                          setCrudEntity('quotes');
                          setEditingId(q.id);
                          setCrudTitle(q.text);
                          setCrudLanguage(q.language || 'en');
                          setCrudThemes((q.themes || []).join(', '));
                          setCrudSummary('');
                        }}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-azure-500/15 hover:text-azure-300"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete quote"
                        onClick={() => handleDeleteCrud('quotes', q.id)}
                        className="rounded-lg p-1.5 text-[var(--sattva-text-muted)] hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        </div>
      )}

      {/* TAB 4: ATTRIBUTION REPORTS */}
      {activeTab === 'reports' && (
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
      )}

      {/* TAB 5: ADMIN SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid gap-6 md:grid-cols-2">
          <SpotlightCard className="p-6">
            <span className="sattva-eyebrow text-azure-300">Runtime &amp; Infrastructure</span>
            <h2 className="mt-1 font-serif text-xl font-semibold">Core API Configuration</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Environment</dt>
                <dd className="font-mono font-semibold">{overview.infrastructure.environment}</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Database Engine</dt>
                <dd className="font-semibold">{overview.infrastructure.database}</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Redis Cache</dt>
                <dd className="font-semibold">{overview.infrastructure.redis}</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Google OAuth</dt>
                <dd className="font-semibold">
                  {overview.infrastructure.oauth_enabled ? 'Enabled' : 'Disabled'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Video Playback</dt>
                <dd className="font-semibold">
                  {overview.infrastructure.video_playback_enabled ? 'Enabled' : 'Disabled'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Default Page Limit</dt>
                <dd className="font-mono">{overview.infrastructure.default_page_limit ?? 20}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--sattva-text-muted)]">Public Rate Limit</dt>
                <dd className="font-mono">
                  {overview.infrastructure.rate_limit_public_per_min ?? 120} req/min
                </dd>
              </div>
            </dl>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            <span className="sattva-eyebrow text-azure-300">Security &amp; Ingestion</span>
            <h2 className="mt-1 font-serif text-xl font-semibold">Admin Session &amp; Pipeline</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Admin Account</dt>
                <dd className="font-mono font-semibold">
                  {overview.infrastructure.admin_email ?? 'admin@sattva.app'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Session Token</dt>
                <dd className="font-semibold text-emerald-300">Active (JWT Bearer)</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Segment Chunking</dt>
                <dd className="font-mono">320 words / chunk</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">Media Upload Mount</dt>
                <dd className="font-mono">/uploads/media</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">HostAsia S3 Bucket</dt>
                <dd className="font-mono">
                  {overview.infrastructure.hostasia_endpoint || 'https://s3.hostasia.in'} /{' '}
                  {overview.infrastructure.hostasia_bucket || 'sattva-media'} (
                  {overview.infrastructure.hostasia_configured ? 'Keys Set' : 'Not Configured'})
                </dd>
              </div>
              <div className="flex justify-between border-b border-[var(--sattva-border-subtle)] pb-2">
                <dt className="text-[var(--sattva-text-muted)]">MinIO / S3 Storage</dt>
                <dd className="font-mono">
                  {overview.infrastructure.minio_endpoint || 'Local fallback'} (
                  {overview.infrastructure.minio_bucket || 'sattva-media'})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--sattva-text-muted)]">API Endpoint</dt>
                <dd className="font-mono">{webConfig.apiBaseUrl}</dd>
              </div>
            </dl>

            {storageTestMsg && (
              <div className="mt-4 rounded-xl border border-azure-400/30 bg-azure-500/10 px-3.5 py-2 text-xs text-azure-200">
                {storageTestMsg}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!adminToken) return;
                  setStorageTestMsg('Testing HostAsia S3 connection...');
                  const res = await fetch(
                    `${webConfig.apiBaseUrl}/api/v1/admin/storage/test?provider=hostasia`,
                    {
                      method: 'POST',
                      headers: { Authorization: `Bearer ${adminToken}` },
                    }
                  );
                  const data = (await res.json()) as { ok?: boolean; detail?: string };
                  setStorageTestMsg(
                    data.ok
                      ? `HostAsia S3 Ready: ${data.detail}`
                      : `HostAsia S3 Check: ${data.detail || 'Failed'}`
                  );
                }}
                className="rounded-full border border-azure-400/50 bg-azure-500/15 px-4 py-2 text-xs font-semibold text-azure-200 hover:bg-azure-500/25"
              >
                Test HostAsia S3
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/ingest')}
                className="rounded-full bg-azure-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Open Content Ingestion
              </button>
              <Link
                to="/settings"
                className="rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold hover:border-azure-300"
              >
                User App Settings
              </Link>
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* Admin-Only Split & Curate Quotes Modal */}
      {curateTalkId && (
        <div
          role="dialog"
          aria-label="Split Talk and Curate Quotes"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="sattva-card-elevated flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-emerald-400/30 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sattva-border-subtle)] bg-emerald-500/10 px-5 py-3.5">
              <div>
                <p className="sattva-eyebrow text-emerald-300">Admin Studio · Split &amp; Quote Curator</p>
                <h2 className="mt-0.5 font-serif text-lg font-semibold">
                  {curateData?.talk.title ?? 'Loading discourse...'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCurateTalkId(null);
                  setCurateData(null);
                  setCurateMsg(null);
                }}
                className="rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-xs font-semibold hover:border-azure-300"
              >
                Close
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {curateMsg && (
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2 text-emerald-200">
                  {curateMsg}
                </div>
              )}

              {curateLoading && (
                <p className="text-[var(--sattva-text-muted)]">Loading segments and quotes...</p>
              )}

              {curateData && (
                <>
                  {/* Split Long Talk into a Standalone Part */}
                  {curateData.segments.length > 1 && (
                    <div className="rounded-xl border border-azure-400/30 bg-azure-500/5 p-4">
                      <p className="sattva-eyebrow mb-2 text-azure-300">
                        Break Long Talk Into a Standalone Part ({curateData.segments.length} segments available)
                      </p>
                      <div className="grid gap-3 md:grid-cols-4">
                        <input
                          type="text"
                          value={splitTitle}
                          onChange={(e) => setSplitTitle(e.target.value)}
                          placeholder="New part title"
                          className="rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3 py-2 text-xs md:col-span-2"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={curateData.segments.length}
                            value={splitStartIdx + 1}
                            onChange={(e) => setSplitStartIdx(Math.max(0, Number(e.target.value) - 1))}
                            aria-label="Start segment"
                            className="w-16 rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-2 py-2 text-xs"
                          />
                          <span className="text-[var(--sattva-text-muted)]">to</span>
                          <input
                            type="number"
                            min={1}
                            max={curateData.segments.length}
                            value={splitEndIdx + 1}
                            onChange={(e) => setSplitEndIdx(Math.max(0, Number(e.target.value) - 1))}
                            aria-label="End segment"
                            className="w-16 rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-2 py-2 text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={splitBusy}
                          onClick={handleSplitTalk}
                          className="rounded-full bg-azure-500 px-4 py-2 font-semibold text-white disabled:opacity-50"
                        >
                          {splitBusy ? 'Splitting…' : 'Create Part Talk'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Segment-by-Segment Quote Curator */}
                  <div className="space-y-3">
                    <p className="sattva-eyebrow text-emerald-300">
                      Segments ({curateData.segments.length}) — Edit any line &amp; save as a verified Quote
                    </p>
                    {curateData.segments.length === 0 ? (
                      <p className="rounded-xl border border-[var(--sattva-border-subtle)] p-4 text-[var(--sattva-text-muted)]">
                        No transcript segments yet. Run Whisper STT transcription or attach a transcript first.
                      </p>
                    ) : (
                      curateData.segments.map((seg) => {
                        const draft = quoteDrafts[seg.id] ?? seg.text;
                        const mm = Math.floor(seg.start_ms / 60000);
                        const ss = String(Math.floor((seg.start_ms % 60000) / 1000)).padStart(2, '0');
                        return (
                          <div
                            key={seg.id}
                            className="rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/60 p-3"
                          >
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className="font-mono text-[10px] font-bold text-azure-300">
                                Segment #{seg.idx + 1} · {mm}:{ss}
                              </span>
                              <button
                                type="button"
                                onClick={() => handlePromoteQuote(seg.id, draft)}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                              >
                                <Sparkles className="size-3" />
                                Save as Quote
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={draft}
                              onChange={(e) =>
                                setQuoteDrafts((prev) => ({ ...prev, [seg.id]: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] p-2 font-serif text-xs focus:border-emerald-400 focus:outline-none"
                            />
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
