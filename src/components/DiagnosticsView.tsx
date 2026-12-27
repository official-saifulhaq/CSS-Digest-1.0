import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  CORE_TOPICS,
  TOPIC_COLORS,
  runDiagnosticsSuite,
  scoreArticle,
  scoreArticleLegacy,
} from '../lib/digestEngine';
import type { DiagnosticAssertion, EnrichedArticle, RawArticle } from '../types/digest';

interface DiagnosticsViewProps {
  articles: EnrichedArticle[];
}

export function DiagnosticsView({ articles }: DiagnosticsViewProps) {
  const [results, setResults] = useState<DiagnosticAssertion[]>([]);
  const [apiCheck, setApiCheck] = useState<DiagnosticAssertion | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [running, setRunning] = useState(false);

  // Side-by-Side Live Classifier Comparison Lab
  const [labTitle, setLabTitle] = useState(
    'Community efforts remind us why local education reforms matter',
  );
  const [labBody, setLabBody] = useState(
    'Parents ask us to strengthen public schools, expand teacher training, and protect the rights of women and children across every district. Citizens urge us to prioritize literacy and local governance accountability.',
  );
  const [labOpinion, setLabOpinion] = useState(true);

  const executeSuite = useCallback(async () => {
    setRunning(true);
    const localChecks = runDiagnosticsSuite(articles);
    setResults(localChecks);

    // Real API Health Assertion
    const start = performance.now();
    try {
      const res = await fetch('/api/health');
      const data = (await res.json()) as {
        ok?: boolean;
        articleCount?: number;
        pdfCount?: number;
        aiConfigured?: boolean;
      };
      setApiCheck({
        id: 'api-health',
        category: 'API',
        name: 'Express API /api/health returns live corpus metadata',
        passed: res.ok && Boolean(data.ok) && (data.articleCount ?? 0) >= 400,
        durationMs: Number((performance.now() - start).toFixed(2)),
        expected: 'HTTP 200 with ≥ 400 articles indexed',
        actual: `HTTP ${res.status} · ${data.articleCount ?? 0} articles · ${data.pdfCount ?? 0} PDFs · AI ${data.aiConfigured ? 'ready' : 'unconfigured'}`,
        detail: 'Verifies live backend connectivity and repository artifact mounting.',
      });
    } catch (err) {
      setApiCheck({
        id: 'api-health',
        category: 'API',
        name: 'Express API /api/health returns live corpus metadata',
        passed: false,
        durationMs: Number((performance.now() - start).toFixed(2)),
        expected: 'HTTP 200 OK',
        actual: err instanceof Error ? err.message : 'Network error',
        detail: 'Backend server could not be reached.',
      });
    } finally {
      setRunning(false);
    }
  }, [articles]);

  useEffect(() => {
    if (articles.length > 0) {
      void executeSuite();
    }
  }, [articles, executeSuite]);

  const allAssertions = apiCheck ? [...results, apiCheck] : results;
  const passedCount = allAssertions.filter((r) => r.passed).length;
  const failedCount = allAssertions.length - passedCount;
  const totalMs = allAssertions.reduce((sum, r) => sum + r.durationMs, 0).toFixed(1);

  const visibleAssertions = allAssertions.filter((r) => {
    if (statusFilter === 'passed') return r.passed;
    if (statusFilter === 'failed') return !r.passed;
    return true;
  });

  const labSample: RawArticle = {
    title: labTitle,
    author: labOpinion ? 'Editorial' : 'Staff Reporter',
    date: '2026-12-27',
    opinion: labOpinion,
    paras: [labBody],
  };
  const labLegacy = scoreArticleLegacy(labSample);
  const labUpgraded = scoreArticle(labSample);

  const samplePresets = [
    {
      label: '"us" pronoun bug',
      title: 'Community efforts remind us why local education reforms matter',
      body: 'Parents ask us to strengthen public schools, expand teacher training, and protect the rights of women and children across every district. Citizens urge us to prioritize literacy and local governance accountability.',
      opinion: true,
    },
    {
      label: 'Zero-hit tie bias',
      title: 'Classical sitar concert draws packed evening courtyard',
      body: 'Traditional musicians performed intricate melodies on sitar and tabla beneath warm lanterns, celebrating acoustic craft and heritage poetry.',
      opinion: false,
    },
    {
      label: 'Constitutional law',
      title: 'Constitutional court hears 18th Amendment devolution petition',
      body: 'Legal counsel argued before the Supreme Court regarding the provincial finance commission formula, National Assembly powers, and federalism in Sindh and Balochistan.',
      opinion: false,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#14213d] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-[#5a5f6b] uppercase">
            Automated Quality Assurance
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#14213d]">
            Diagnostics &amp; Test Suite
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void executeSuite()}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-sm bg-[#14213d] px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#1f3157] disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          {running ? 'Running Suite…' : 'Re-run All Tests'}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="mt-6 grid grid-cols-2 border border-[#E5DFD5] bg-white lg:grid-cols-4">
        <div className="border-r border-b border-[#E5DFD5] p-5 lg:border-b-0">
          <p className="text-xs text-[#5a5f6b]">Total Assertions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#14213d] tabular-nums">
            {allAssertions.length}
          </p>
        </div>
        <div className="border-b border-[#E5DFD5] p-5 lg:border-r lg:border-b-0">
          <p className="text-xs text-[#5a5f6b]">Passed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1e4d38] tabular-nums">
            {passedCount}
          </p>
        </div>
        <div className="border-r border-[#E5DFD5] p-5">
          <p className="text-xs text-[#5a5f6b]">Failed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#9b2226] tabular-nums">
            {failedCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5a5f6b]">Execution Time</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#14213d] tabular-nums">
            {totalMs} <span className="text-xs font-normal text-[#5a5f6b]">ms</span>
          </p>
        </div>
      </div>

      {/* Assertions List */}
      <section className="mt-8 border border-[#E5DFD5] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD5] px-5 py-3">
          <div className="flex items-center gap-1 rounded-sm bg-[#F3EFE8] p-1">
            {(['all', 'passed', 'failed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-sm px-3 py-1 text-xs font-medium capitalize ${
                  statusFilter === status ? 'bg-white text-[#14213d] shadow-xs' : 'text-[#5a5f6b]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <p className="font-mono text-xs text-[#5a5f6b]">CLI equivalent: npm test</p>
        </div>

        <div className="divide-y divide-[#E5DFD5]">
          {visibleAssertions.map((a) => (
            <div key={a.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                {a.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1e4d38]" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9b2226]" />
                )}
                <div>
                  <p className="text-sm font-medium text-[#14213d]">
                    {a.name}{' '}
                    <span className="font-mono text-xs font-normal text-[#5a5f6b]">
                      · {a.category}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#5a5f6b]">{a.detail}</p>
                  <p className="mt-1 font-mono text-[11px] text-[#181a20]">
                    Expected: {a.expected} · Actual: {a.actual}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#5a5f6b] tabular-nums">
                {a.durationMs.toFixed(2)} ms
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Legacy vs Upgraded Classifier Comparison Lab */}
      <section className="mt-10 border border-[#E5DFD5] bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E5DFD5] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#14213d]">
              Legacy vs. Upgraded Classifier Lab
            </h2>
            <p className="mt-1 text-xs text-[#5a5f6b]">
              Test any headline and excerpt to compare the original Python algorithm against the upgraded phrase-aware engine.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {samplePresets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setLabTitle(p.title);
                  setLabBody(p.body);
                  setLabOpinion(p.opinion);
                }}
                className="rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-2.5 py-1 text-xs text-[#14213d] hover:border-[#14213d]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div>
              <label className="block text-xs font-semibold text-[#5a5f6b]">Headline</label>
              <input
                type="text"
                value={labTitle}
                onChange={(e) => setLabTitle(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#14213d]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5a5f6b]">Article Excerpt</label>
              <textarea
                rows={4}
                value={labBody}
                onChange={(e) => setLabBody(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#14213d]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#181a20]">
              <input
                type="checkbox"
                checked={labOpinion}
                onChange={(e) => setLabOpinion(e.target.checked)}
              />
              Mark as Opinion / Editorial (+12 priority bonus)
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="border border-[#E5DFD5] bg-[#FBF9F5] p-4">
              <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                Legacy digest.py
              </p>
              <p className="mt-2 font-serif text-xl font-bold text-[#14213d]">{labLegacy.topic}</p>
              <p className="mt-1 font-mono text-xs text-[#5a5f6b] tabular-nums">
                Score: {labLegacy.score.toFixed(2)}
              </p>
              <div className="mt-3 space-y-1.5 text-xs">
                {CORE_TOPICS.map((t) => (
                  <div key={t} className="flex justify-between">
                    <span className="text-[#5a5f6b]">{t}</span>
                    <span className="font-mono tabular-nums text-[#181a20]">
                      {labLegacy.hits[t]} hits
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#14213d] bg-white p-4">
              <p className="text-xs font-semibold tracking-wider text-[#9b2226] uppercase">
                Upgraded Engine
              </p>
              <p
                className="mt-2 font-serif text-xl font-bold"
                style={{ color: TOPIC_COLORS[labUpgraded.topic] }}
              >
                {labUpgraded.topic}
              </p>
              <p className="mt-1 font-mono text-xs text-[#5a5f6b] tabular-nums">
                Score: {labUpgraded.score.toFixed(2)}
              </p>
              <div className="mt-3 space-y-1.5 text-xs">
                {CORE_TOPICS.map((t) => (
                  <div key={t} className="flex justify-between">
                    <span className="text-[#5a5f6b]">{t}</span>
                    <span className="font-mono tabular-nums text-[#14213d]">
                      {labUpgraded.topicScores[t].toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
