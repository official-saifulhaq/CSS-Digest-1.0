import { Download, Loader2, Printer, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_TOPICS,
  CORE_TOPICS,
  buildBalancedDigest,
  formatDisplayDate,
} from '../lib/digestEngine';
import type { ArticleNotes, EnrichedArticle, TopicName, VocabularyEntry } from '../types/digest';

interface DigestBuilderViewProps {
  articles: EnrichedArticle[];
  vocabulary: VocabularyEntry[];
  queueUrls: string[];
  savedNotes: Record<string, ArticleNotes>;
  onClearQueue: () => void;
}

export function DigestBuilderView({
  articles,
  vocabulary,
  queueUrls,
  savedNotes,
  onClearQueue,
}: DigestBuilderViewProps) {
  const [useCustomQueue, setUseCustomQueue] = useState(queueUrls.length > 0);
  const [windowDays, setWindowDays] = useState(7);
  const [maxArticles, setMaxArticles] = useState(12);
  const [opinionsOnly, setOpinionsOnly] = useState(true);
  const [includeTopics, setIncludeTopics] = useState<TopicName[]>(CORE_TOPICS);
  const [includeToc, setIncludeToc] = useState(true);
  const [includeNotesBox, setIncludeNotesBox] = useState(true);
  const [includeVocab, setIncludeVocab] = useState(true);
  const [editionLabel, setEditionLabel] = useState('Week ending 27 December 2026');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  const digest = useMemo(
    () =>
      buildBalancedDigest(
        articles,
        {
          windowDays,
          maxArticles,
          opinionsOnly,
          includeTopics,
          includeToc,
          includeNotesBox,
          includeVocab,
          editionLabel,
          customUrls: useCustomQueue && queueUrls.length > 0 ? queueUrls : undefined,
        },
        vocabulary,
      ),
    [
      articles,
      vocabulary,
      windowDays,
      maxArticles,
      opinionsOnly,
      includeTopics,
      includeToc,
      includeNotesBox,
      includeVocab,
      editionLabel,
      useCustomQueue,
      queueUrls,
    ],
  );

  const toggleTopic = (topic: TopicName) => {
    setIncludeTopics((prev) =>
      prev.includes(topic)
        ? prev.length > 1
          ? prev.filter((t) => t !== topic)
          : prev
        : [...prev, topic],
    );
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      `# CSS Digest`,
      `*${editionLabel}* — ${digest.items.length} articles (~${digest.estimatedPages} pages)`,
      '',
      '## Table of Contents',
      ...digest.items.map(
        (a, idx) => `${idx + 1}. **${a.title}** — ${a.analysis.topic} (${a.author}, ${a.date})`,
      ),
      '',
      '---',
      '',
    ];

    for (const a of digest.items) {
      lines.push(`### ${a.opinion ? 'OPINION' : 'NEWS'} · ${a.analysis.topic}`);
      lines.push(`## ${a.title}`);
      lines.push(`*${a.author} · Dawn, ${a.date}*`);
      lines.push('');
      for (const p of a.paras) {
        lines.push(p);
        lines.push('');
      }
      const notes = savedNotes[a.url] || a.notes;
      if (notes) {
        lines.push('> **Exam Notes**');
        lines.push(`> ${notes.summary}`);
        for (const arg of notes.arguments) lines.push(`> - ${arg}`);
        lines.push(`> **Question:** ${notes.question}`);
        lines.push('');
      }
      lines.push('---', '');
    }

    if (includeVocab && digest.vocabulary.length > 0) {
      lines.push('## Vocabulary of the Week', '');
      for (const v of digest.vocabulary) {
        lines.push(`- **${v.word}** (${v.topic}): ${v.contextSentence}`);
      }
    }

    downloadFile(lines.join('\n'), 'CSS_Digest.md', 'text/markdown;charset=utf-8');
  };

  const handleExportJson = () => {
    const payload = {
      edition: editionLabel,
      generatedAt: new Date().toISOString(),
      articleCount: digest.items.length,
      estimatedPages: digest.estimatedPages,
      paperCounts: digest.paperCounts,
      articles: digest.items.map((a) => ({
        title: a.title,
        author: a.author,
        date: a.date,
        url: a.url,
        topic: a.analysis.topic,
        opinion: a.opinion,
        score: a.analysis.score,
        paras: a.paras,
        notes: savedNotes[a.url] || a.notes || null,
      })),
    };
    downloadFile(JSON.stringify(payload, null, 2), 'CSS_Digest.json', 'application/json');
  };

  const handleDownloadPdf = async () => {
    setPdfLoading(true);
    setPdfFeedback(null);
    try {
      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          editionLabel,
          includeToc,
          includeNotesBox,
          includeVocab,
          paperCounts: digest.paperCounts,
          articles: digest.items.map((a) => ({
            title: a.title,
            author: a.author,
            date: a.date,
            topic: a.analysis.topic,
            opinion: a.opinion,
            paras: a.paras,
            notes: savedNotes[a.url] || a.notes || null,
          })),
          vocabulary: digest.vocabulary.map((v) => ({
            word: v.word,
            topic: v.topic,
            contextSentence: v.contextSentence,
          })),
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `PDF export failed (HTTP ${res.status})`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const filename = `CSS_Digest_${new Date().toISOString().slice(0, 10)}.pdf`;
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setPdfFeedback(`Downloaded ${filename} (${Math.round(blob.size / 1024)} KB)`);
    } catch (err) {
      setPdfFeedback(err instanceof Error ? err.message : 'Unable to generate PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      {/* Controls Header (hidden in print) */}
      <div className="no-print">
        <div className="flex flex-col justify-between gap-4 border-b border-[#14213d] pb-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#5a5f6b] uppercase">
              A4 Landscape Broadsheet Composer
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#14213d]">
              Weekly PDF Digest Builder
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#14213d] hover:border-[#14213d]"
            >
              <Download className="h-3.5 w-3.5" />
              Markdown
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#14213d] hover:border-[#14213d]"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#14213d] hover:border-[#14213d]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
            <button
              type="button"
              disabled={pdfLoading || digest.items.length === 0}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#9b2226] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b23236] disabled:opacity-60"
            >
              {pdfLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              {pdfLoading ? 'Generating PDF…' : 'Download PDF'}
            </button>
          </div>
        </div>

        {pdfFeedback && (
          <p className="mt-3 text-xs font-mono text-[#14213d]">{pdfFeedback}</p>
        )}

        {/* Builder Config Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 border border-[#E5DFD5] bg-white p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div>
              <label className="block text-xs font-semibold text-[#5a5f6b]">Edition Label</label>
              <input
                type="text"
                value={editionLabel}
                onChange={(e) => setEditionLabel(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#14213d]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5a5f6b]">Date Window</label>
                <select
                  value={windowDays}
                  onChange={(e) => setWindowDays(Number(e.target.value))}
                  disabled={useCustomQueue && queueUrls.length > 0}
                  className="mt-1 w-full rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#14213d] disabled:opacity-50"
                >
                  <option value={7}>Last 7 days</option>
                  <option value={14}>Last 14 days</option>
                  <option value={365}>Full archive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5a5f6b]">Max Articles</label>
                <select
                  value={maxArticles}
                  onChange={(e) => setMaxArticles(Number(e.target.value))}
                  className="mt-1 w-full rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#14213d]"
                >
                  {[6, 10, 12, 15, 20].map((n) => (
                    <option key={n} value={n}>
                      {n} articles
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#181a20]">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={opinionsOnly}
                  onChange={(e) => setOpinionsOnly(e.target.checked)}
                />
                Opinions only
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeToc}
                  onChange={(e) => setIncludeToc(e.target.checked)}
                />
                Table of contents
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeNotesBox}
                  onChange={(e) => setIncludeNotesBox(e.target.checked)}
                />
                Exam notes box
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeVocab}
                  onChange={(e) => setIncludeVocab(e.target.checked)}
                />
                Vocabulary appendix
              </label>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs font-semibold text-[#5a5f6b]">Included CSS Papers (Round-Robin)</p>
            <div className="flex flex-wrap gap-2">
              {ALL_TOPICS.map((topic) => {
                const active = includeTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#14213d] bg-[#14213d] text-white'
                        : 'border-[#E5DFD5] bg-[#FBF9F5] text-[#5a5f6b]'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>

            {queueUrls.length > 0 && (
              <div className="flex items-center justify-between border-t border-[#E5DFD5] pt-3 text-xs">
                <label className="flex items-center gap-2 font-medium text-[#14213d]">
                  <input
                    type="checkbox"
                    checked={useCustomQueue}
                    onChange={(e) => setUseCustomQueue(e.target.checked)}
                  />
                  Use my custom queue ({queueUrls.length} articles)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomQueue(false);
                    onClearQueue();
                  }}
                  className="inline-flex items-center gap-1 text-[#9b2226] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between border-t border-[#E5DFD5] pt-4 lg:col-span-2 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
            <div>
              <p className="text-xs text-[#5a5f6b]">Estimated Layout</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#14213d] tabular-nums">
                {digest.estimatedPages} <span className="text-xs font-normal">pages</span>
              </p>
              <p className="mt-1 font-mono text-xs text-[#5a5f6b] tabular-nums">
                {digest.items.length} articles · {digest.totalWords.toLocaleString()} words
              </p>
            </div>
            <p className="mt-4 text-[11px] leading-snug text-[#5a5f6b]">
              Prints in crisp A4 landscape two-column magazine format.
            </p>
          </div>
        </div>
      </div>

      {/* Live Printable Magazine Broadsheet Preview */}
      <div className="print-sheet mt-8 space-y-8 border border-[#E5DFD5] bg-white p-6 shadow-sm sm:p-10">
        {/* Cover Page */}
        <section className="print-page-break">
          <div className="bg-[#14213d] px-8 py-12 text-white">
            <h2 className="font-serif text-4xl font-bold sm:text-5xl">CSS Digest</h2>
            <p className="mt-2 font-serif text-lg italic text-[#e5dfd5]">{editionLabel}</p>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#e5e7eb]">
              A balanced selection of Dawn opinions, editorials, and news reports structured by CSS
              exam paper, with study prompts and contextual vocabulary.
            </p>
          </div>
          <div className="h-1.5 bg-[#9b2226]" />

          <div className="mt-8">
            <h3 className="font-serif text-xl font-bold text-[#14213d]">This week at a glance</h3>
            <p className="mt-1 text-xs font-medium text-[#9b2226]">
              {digest.items.length} articles ·{' '}
              {Object.entries(digest.paperCounts)
                .map(([t, c]) => `${t}: ${c}`)
                .join(' · ')}
            </p>

            {includeToc && (
              <div className="mt-6 columns-1 gap-8 border-t border-[#E5DFD5] pt-5 sm:columns-2">
                {digest.items.map((item, idx) => (
                  <p key={item.id} className="mb-2 break-inside-avoid text-xs leading-snug text-[#14213d]">
                    <span className="font-mono font-semibold text-[#9b2226]">{idx + 1}.</span>{' '}
                    <span className="font-medium">{item.title}</span>{' '}
                    <span className="text-[#5a5f6b]">({item.analysis.topic})</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Body Articles in Two-Column Magazine Layout */}
        <section className="print-two-col space-y-12">
          {digest.items.map((a) => {
            const notes = savedNotes[a.url] || a.notes;
            return (
              <article key={a.id} className="print-article-gap border-b border-[#E5DFD5] pb-12">
                <p className="text-[11px] font-bold tracking-wider text-[#9b2226] uppercase">
                  {a.opinion ? 'Opinion' : 'News'} · {a.analysis.topic}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-bold leading-tight text-[#14213d]">
                  {a.title}
                </h3>
                <p className="mt-1 text-xs text-[#5a5f6b]">
                  {a.author} · Dawn, {formatDisplayDate(a.date)}
                </p>
                <div className="mt-3 space-y-2.5 text-[13px] leading-[1.68] text-[#181a20]">
                  {a.paras.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>

                {includeNotesBox && (
                  <div className="print-avoid-break mt-6 border border-[#E5DFD5] bg-[#f3f1ec] p-5 text-xs text-[#14213d]">
                    <p className="font-bold tracking-wide uppercase">
                      {notes ? 'Study Notes & Takeaways' : 'Personal Notes & Takeaways'}
                    </p>
                    {notes ? (
                      <div className="mt-2 space-y-2 leading-relaxed">
                        <p>{notes.summary}</p>
                        <ul className="list-disc pl-4">
                          {notes.arguments.map((arg, i) => (
                            <li key={i}>{arg}</li>
                          ))}
                        </ul>
                        <p>
                          <strong>Question:</strong> {notes.question}
                        </p>
                        <div className="pt-3">
                          <p className="text-[11px] italic text-[#5a5f6b]">Your notes:</p>
                          {[0, 1, 2, 3].map((line) => (
                            <div key={line} className="h-7 border-b border-[#c5c9d2]" />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-0 text-[#5a5f6b]">
                        <div className="flex items-end gap-2 h-7 border-b border-[#c5c9d2] pb-1">
                          <span className="shrink-0 font-semibold text-[11px]">Key argument:</span>
                        </div>
                        <div className="flex items-end gap-2 h-7 border-b border-[#c5c9d2] pb-1">
                          <span className="shrink-0 font-semibold text-[11px]">Evidence / Data:</span>
                        </div>
                        <div className="flex items-end gap-2 h-7 border-b border-[#c5c9d2] pb-1">
                          <span className="shrink-0 font-semibold text-[11px]">Vocabulary:</span>
                        </div>
                        <div className="flex items-end gap-2 h-7 border-b border-[#c5c9d2] pb-1">
                          <span className="shrink-0 font-semibold text-[11px]">Possible question:</span>
                        </div>
                        {[0, 1, 2, 3].map((line) => (
                          <div key={line} className="h-7 border-b border-[#c5c9d2]" />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* Vocabulary Appendix */}
        {includeVocab && digest.vocabulary.length > 0 && (
          <section className="border-t border-[#14213d] pt-6">
            <h3 className="font-serif text-2xl font-bold text-[#14213d]">Vocabulary of the week</h3>
            <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {digest.vocabulary.map((v) => (
                <div key={v.word} className="border-b border-[#E5DFD5] pb-2 text-xs">
                  <span className="font-bold capitalize text-[#14213d]">{v.word}</span>
                  <span className="text-[#5a5f6b]"> ({v.topic}): {v.contextSentence}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
