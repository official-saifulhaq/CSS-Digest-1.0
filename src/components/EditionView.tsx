import { ArrowRight, BookOpen, Download, RefreshCw } from 'lucide-react';
import { CORE_TOPICS, TOPIC_COLORS, formatDisplayDate } from '../lib/digestEngine';
import { EDITORIAL_IMAGES } from '../lib/studyStorage';
import type { AnalyticsSummary, AppView, EnrichedArticle, TopicName } from '../types/digest';

interface ArchivePdf {
  name: string;
  sizeBytes: number;
  modified: string;
}

interface EditionViewProps {
  articles: EnrichedArticle[];
  analytics: AnalyticsSummary;
  readUrls: Set<string>;
  pdfs: ArchivePdf[];
  fetchingFeeds: boolean;
  feedMessage: string | null;
  onRefreshFeeds: () => void;
  onOpenArticle: (article: EnrichedArticle) => void;
  onNavigate: (view: AppView, topicFilter?: TopicName | 'All') => void;
}

function getTopicImage(topic: TopicName): string {
  if (topic === 'Pakistan Affairs') return EDITORIAL_IMAGES.pakistanAffairs;
  if (topic === 'International Relations') return EDITORIAL_IMAGES.international;
  return EDITORIAL_IMAGES.economyEnv;
}

function formatKb(bytes: number): string {
  return `${Math.round(bytes / 1024)} KB`;
}

export function EditionView({
  articles,
  analytics,
  readUrls,
  pdfs,
  fetchingFeeds,
  feedMessage,
  onRefreshFeeds,
  onOpenArticle,
  onNavigate,
}: EditionViewProps) {
  const leadStory =
    articles.find((a) => a.opinion && a.analysis.isEditorial) ||
    articles.find((a) => a.opinion) ||
    articles[0];

  const featuredTopics: TopicName[] = ['Pakistan Affairs', 'International Relations', 'Economy'];
  const featuredCards = featuredTopics
    .map((topic) =>
      articles.find((a) => a.url !== leadStory?.url && a.analysis.topic === topic && a.opinion) ||
      articles.find((a) => a.url !== leadStory?.url && a.analysis.topic === topic),
    )
    .filter((a): a is EnrichedArticle => Boolean(a));

  const usedIds = new Set([leadStory?.url, ...featuredCards.map((c) => c.url)]);
  const deskList = articles.filter((a) => a.opinion && !usedIds.has(a.url)).slice(0, 8);

  const readCount = articles.filter((a) => readUrls.has(a.url)).length;
  const readPct = articles.length > 0 ? Math.round((readCount / articles.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden border border-[#E5DFD5] bg-[#14213d] lg:grid-cols-12">
        <div className="flex flex-col justify-between p-8 text-[#FBF9F5] lg:col-span-7 lg:p-12">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#d6cebe] uppercase">
              Weekly Dawn Study Edition · {analytics.dateMin ? formatDisplayDate(analytics.dateMin) : ''} –{' '}
              {analytics.dateMax ? formatDisplayDate(analytics.dateMax) : ''}
            </p>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl">
              Sharper reading for the CSS examination.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#e5e7eb]">
              An upgraded editorial studio for the official CSS Digest repository—pairing{' '}
              {analytics.totalArticles} archived Dawn articles with phrase-aware paper classification,
              interactive analytics, printable A4 broadsheets, exam drills, and automated diagnostics.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {leadStory && (
              <button
                type="button"
                onClick={() => onOpenArticle(leadStory)}
                className="inline-flex items-center gap-2 rounded-sm bg-[#9b2226] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#b23236]"
              >
                <BookOpen className="h-4 w-4" />
                Read Lead Editorial
              </button>
            )}
            <button
              type="button"
              onClick={onRefreshFeeds}
              disabled={fetchingFeeds}
              className="inline-flex items-center gap-2 rounded-sm border border-[#FBF9F5]/30 px-5 py-2.5 text-sm font-medium text-[#FBF9F5] whitespace-nowrap transition-colors hover:bg-white/10 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${fetchingFeeds ? 'animate-spin' : ''}`} />
              {fetchingFeeds ? 'Fetching Dawn Feeds…' : 'Refresh Dawn Feeds'}
            </button>
          </div>

          {feedMessage && (
            <p className="mt-4 text-xs font-mono text-[#e5dfd5]">{feedMessage}</p>
          )}
        </div>

        <div className="relative min-h-[280px] bg-[#0e172a] lg:col-span-5 lg:min-h-full">
          <img
            src={EDITORIAL_IMAGES.heroDesk}
            alt="Folded broadsheet newspaper alongside constitutional law books and brass desk lamp"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e172a]/70 via-transparent to-[#0e172a]/10"
          />
          <div className="absolute right-6 bottom-5 left-6 flex items-center justify-between text-xs text-[#f3efe8]">
            <span className="font-serif italic">Dawn RSS Archive · 4 Feeds</span>
            <span className="font-mono tabular-nums">{analytics.usedCount} in latest PDF</span>
          </div>
        </div>
      </section>
      <div className="h-[3px] w-full bg-[#9b2226]" aria-hidden="true" />

      {/* Full-width 4-Column Edition KPI Strip */}
      <section className="mt-6 grid grid-cols-2 border-y border-[#E5DFD5] bg-[#FBF9F5] lg:grid-cols-4">
        <div className="border-b border-r border-[#E5DFD5] px-5 py-5 lg:border-b-0">
          <p className="text-xs font-medium tracking-wider text-[#5a5f6b] uppercase">Archived Corpus</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#14213d] tabular-nums">
            {analytics.totalArticles}
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            {analytics.opinionCount} opinions · {analytics.newsCount} news reports
          </p>
        </div>

        <div className="border-b border-[#E5DFD5] px-5 py-5 lg:border-r lg:border-b-0">
          <p className="text-xs font-medium tracking-wider text-[#5a5f6b] uppercase">CSS Papers Covered</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#14213d] tabular-nums">
            {CORE_TOPICS.length}
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            {analytics.changedByUpgradeCount} reclassified by upgraded engine
          </p>
        </div>

        <div className="border-r border-[#E5DFD5] px-5 py-5">
          <p className="text-xs font-medium tracking-wider text-[#5a5f6b] uppercase">Reading Depth</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#14213d] tabular-nums">
            {analytics.avgWords} <span className="text-base font-normal text-[#5a5f6b]">words</span>
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            {Math.round(analytics.totalWords / 1000).toLocaleString()}k total archive words
          </p>
        </div>

        <div className="px-5 py-5">
          <p className="text-xs font-medium tracking-wider text-[#5a5f6b] uppercase">Study Progress</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#9b2226] tabular-nums">
            {readCount}{' '}
            <span className="text-base font-normal text-[#5a5f6b]">/ {analytics.totalArticles}</span>
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">{readPct}% read in this browser</p>
        </div>
      </section>

      {/* Tier 1: Lead Editorial Story */}
      {leadStory && (
        <section className="mt-12 border-b border-[#E5DFD5] pb-12">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#14213d] pb-2">
            <h2 className="font-serif text-xl font-bold text-[#14213d]">Lead Selection</h2>
            <span className="text-xs text-[#5a5f6b] font-mono tabular-nums">
              Signal Score {leadStory.analysis.score.toFixed(1)}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5a5f6b]">
                <span className="font-semibold text-[#9b2226]">
                  {leadStory.opinion ? 'Opinion' : 'News'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{leadStory.analysis.topic}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDisplayDate(leadStory.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{leadStory.analysis.readingMinutes} min read</span>
              </div>

              <button
                type="button"
                onClick={() => onOpenArticle(leadStory)}
                className="mt-3 block text-left group"
              >
                <h3 className="font-serif text-3xl font-bold leading-tight text-[#14213d] transition-colors group-hover:text-[#9b2226] sm:text-4xl">
                  {leadStory.title}
                </h3>
              </button>

              <p className="mt-2 text-sm font-medium text-[#5a5f6b]">By {leadStory.author}</p>

              <p className="editorial-dropcap mt-5 max-w-2xl text-base leading-[1.78] text-[#181a20]">
                {leadStory.paras[0]}
              </p>

              <button
                type="button"
                onClick={() => onOpenArticle(leadStory)}
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#14213d] transition-colors hover:text-[#9b2226]"
              >
                Open full article and exam notes
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col justify-between border-t border-[#E5DFD5] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
              <div>
                <h4 className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                  CSS Paper Signals
                </h4>
                <div className="mt-4 space-y-3">
                  {CORE_TOPICS.map((topic) => {
                    const val = leadStory.analysis.topicScores[topic];
                    const max = Math.max(
                      ...Object.values(leadStory.analysis.topicScores),
                      1,
                    );
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={topic}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#181a20]">{topic}</span>
                          <span className="font-mono text-[#5a5f6b] tabular-nums">
                            {val.toFixed(1)}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full bg-[#EFECE5]">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: TOPIC_COLORS[topic],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-8 border-t border-[#E5DFD5] pt-5">
                <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                  Matched Terms
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#14213d]">
                  {leadStory.analysis.topic !== 'General Affairs' &&
                  leadStory.analysis.matchedTerms[leadStory.analysis.topic].length > 0
                    ? leadStory.analysis.matchedTerms[leadStory.analysis.topic].join(' · ')
                    : 'General current affairs coverage'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tier 2: Featured Cross-Paper Trio */}
      <section className="mt-12">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#14213d] pb-2">
          <h2 className="font-serif text-xl font-bold text-[#14213d]">Featured Across CSS Papers</h2>
          <button
            type="button"
            onClick={() => onNavigate('library', 'All')}
            className="text-xs font-semibold text-[#9b2226] hover:underline whitespace-nowrap"
          >
            Browse all {analytics.totalArticles} articles
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
          {featuredCards.map((article) => (
            <article key={article.id} className="flex flex-col border-b border-[#E5DFD5] pb-6 md:border-b-0 md:pb-0">
              <button
                type="button"
                onClick={() => onOpenArticle(article)}
                className="group relative aspect-[4/3] w-full overflow-hidden bg-[#f3efe8] text-left"
              >
                <img
                  src={getTopicImage(article.analysis.topic)}
                  alt={`${article.analysis.topic} editorial feature`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#5a5f6b]">
                <span className="font-semibold" style={{ color: TOPIC_COLORS[article.analysis.topic] }}>
                  {article.analysis.topic}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDisplayDate(article.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{article.analysis.readingMinutes} min</span>
              </div>

              <button
                type="button"
                onClick={() => onOpenArticle(article)}
                className="mt-2 text-left group"
              >
                <h3 className="font-serif text-xl font-bold leading-snug text-[#14213d] transition-colors group-hover:text-[#9b2226]">
                  {article.title}
                </h3>
              </button>

              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#5a5f6b]">
                {article.paras[0]}
              </p>

              <div className="mt-auto flex items-center justify-between pt-4 text-xs text-[#5a5f6b]">
                <span>{article.author}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('library', article.analysis.topic)}
                  className="font-medium text-[#14213d] hover:text-[#9b2226]"
                >
                  More in paper
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Tier 3: Opinion Desk List + Archive PDFs */}
      <section className="mt-14 grid grid-cols-1 gap-10 border-t border-[#E5DFD5] pt-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex items-baseline justify-between border-b border-[#14213d] pb-2">
            <h2 className="font-serif text-xl font-bold text-[#14213d]">Opinion & Editorial Desk</h2>
            <button
              type="button"
              onClick={() => onNavigate('exam')}
              className="text-xs font-semibold text-[#14213d] hover:text-[#9b2226] whitespace-nowrap"
            >
              Open Exam Lab
            </button>
          </div>

          <div className="divide-y divide-[#E5DFD5]">
            {deskList.map((article, idx) => {
              const isRead = readUrls.has(article.url);
              return (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="group flex w-full items-start gap-5 py-4 text-left transition-colors hover:bg-[#F3EFE8]/60"
                >
                  <span className="mt-0.5 font-mono text-sm font-semibold text-[#9b2226] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5a5f6b]">
                      <span>{article.analysis.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDisplayDate(article.date)}</span>
                      {isRead && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#1e4d38]">Read</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-[#14213d] transition-colors group-hover:text-[#9b2226]">
                      {article.title}
                    </h3>
                  </div>
                  <span className="hidden shrink-0 font-mono text-xs text-[#5a5f6b] tabular-nums sm:inline">
                    {article.analysis.readingMinutes}m
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Repository PDFs & Quick Tools */}
        <aside className="lg:col-span-4">
          <div className="border-b border-[#14213d] pb-2">
            <h2 className="font-serif text-xl font-bold text-[#14213d]">Repository PDF Archive</h2>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[#5a5f6b]">
            Original weekly editions generated by the GitHub Actions workflow inside{' '}
            <span className="font-mono text-xs text-[#14213d]">official-saifulhaq/Css-digest</span>.
          </p>

          <div className="mt-4 divide-y divide-[#E5DFD5] border-y border-[#E5DFD5]">
            {pdfs.length > 0 ? (
              pdfs.map((pdf) => (
                <a
                  key={pdf.name}
                  href={`/api/pdfs/${encodeURIComponent(pdf.name)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between py-3.5 text-sm transition-colors hover:bg-[#F3EFE8]/60"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#14213d]">{pdf.name}</p>
                    <p className="font-mono text-xs text-[#5a5f6b] tabular-nums">
                      {formatKb(pdf.sizeBytes)} · PDF Document
                    </p>
                  </div>
                  <Download className="h-4 w-4 shrink-0 text-[#9b2226]" />
                </a>
              ))
            ) : (
              <p className="py-4 text-xs text-[#5a5f6b]">No archived PDF files found in data/.</p>
            )}
          </div>

          <div className="mt-6 border border-[#E5DFD5] bg-[#F3EFE8] p-5">
            <h3 className="font-serif text-lg font-bold text-[#14213d]">What was upgraded</h3>
            <ul className="mt-3 space-y-2.5 text-sm leading-snug text-[#181a20]">
              <li>Fixed &ldquo;us&rdquo; pronoun misclassifications and zero-hit default bias in scoring.</li>
              <li>Added live analytics charts covering all {analytics.totalArticles} Dawn items.</li>
              <li>Built Gemini exam notes, essay outlines, vocabulary drills, and MCQs.</li>
              <li>Added 19 automated QA tests runnable both in-browser and via CLI.</li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('diagnostics')}
              className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#9b2226] uppercase hover:underline"
            >
              Run diagnostics suite
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}
