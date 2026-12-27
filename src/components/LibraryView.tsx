import { Bookmark, Check, FilePlus2, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALL_TOPICS, TOPIC_COLORS, formatDisplayDate } from '../lib/digestEngine';
import type { EnrichedArticle, TopicName } from '../types/digest';

type TypeFilter = 'all' | 'opinion' | 'news' | 'used' | 'bookmarked' | 'reclassified';
type SortMode = 'date' | 'score' | 'length';

interface LibraryViewProps {
  articles: EnrichedArticle[];
  initialTopic?: TopicName | 'All';
  readUrls: Set<string>;
  bookmarkedUrls: Set<string>;
  queueUrls: Set<string>;
  onOpenArticle: (article: EnrichedArticle) => void;
  onToggleBookmark: (url: string) => void;
  onToggleQueue: (url: string) => void;
}

const PAGE_SIZE = 30;

export function LibraryView({
  articles,
  initialTopic = 'All',
  readUrls,
  bookmarkedUrls,
  queueUrls,
  onOpenArticle,
  onToggleBookmark,
  onToggleQueue,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<TopicName | 'All'>(initialTopic);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('date');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = articles.filter((a) => {
      if (topicFilter !== 'All' && a.analysis.topic !== topicFilter) return false;
      if (typeFilter === 'opinion' && !a.opinion) return false;
      if (typeFilter === 'news' && a.opinion) return false;
      if (typeFilter === 'used' && !a.used) return false;
      if (typeFilter === 'bookmarked' && !bookmarkedUrls.has(a.url)) return false;
      if (typeFilter === 'reclassified' && !a.changedByUpgrade) return false;

      if (q) {
        const hay = `${a.title} ${a.author} ${a.analysis.topic} ${a.paras[0] ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score') return b.analysis.score - a.analysis.score;
      if (sortBy === 'length') return b.analysis.wordCount - a.analysis.wordCount;
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.analysis.score - a.analysis.score;
    });
  }, [articles, query, topicFilter, typeFilter, sortBy, bookmarkedUrls]);

  const shown = filtered.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#14213d] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-[#5a5f6b] uppercase">
            Complete Archive
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#14213d]">Article Library</h1>
        </div>
        <p className="font-mono text-xs text-[#5a5f6b] tabular-nums">
          Showing {shown.length} of {filtered.length} matching ({articles.length} total)
        </p>
      </div>

      {/* Controls Bar */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5a5f6b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search titles, authors, topics, or excerpts…"
              className="w-full rounded-sm border border-[#E5DFD5] bg-white py-2.5 pr-10 pl-10 text-sm text-[#181a20] placeholder:text-[#8c919b] focus:border-[#14213d] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#5a5f6b] hover:text-[#14213d]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by CSS paper"
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value as TopicName | 'All');
              setVisibleCount(PAGE_SIZE);
            }}
            className="rounded-sm border border-[#E5DFD5] bg-white px-3.5 py-2.5 text-sm text-[#14213d] focus:border-[#14213d] focus:outline-none"
          >
            <option value="All">All CSS Papers</option>
            {ALL_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort articles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="rounded-sm border border-[#E5DFD5] bg-white px-3.5 py-2.5 text-sm text-[#14213d] focus:border-[#14213d] focus:outline-none"
          >
            <option value="date">Sort: Newest</option>
            <option value="score">Sort: Highest Signal</option>
            <option value="length">Sort: Longest Read</option>
          </select>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-sm bg-[#F3EFE8] p-1">
          {(
            [
              ['all', 'All'],
              ['opinion', 'Opinions'],
              ['news', 'News'],
              ['used', 'In Latest PDF'],
              ['reclassified', 'Reclassified'],
              ['bookmarked', 'Bookmarked'],
            ] as [TypeFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTypeFilter(id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-sm px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                typeFilter === id
                  ? 'bg-white text-[#14213d] shadow-xs'
                  : 'text-[#5a5f6b] hover:text-[#14213d]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {shown.length === 0 ? (
        <div className="mt-12 border border-[#E5DFD5] bg-white px-6 py-16 text-center">
          <p className="font-serif text-xl font-bold text-[#14213d]">No matching articles</p>
          <p className="mt-2 text-sm text-[#5a5f6b]">
            Try clearing your search term or switching back to all CSS papers.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTopicFilter('All');
              setTypeFilter('all');
            }}
            className="mt-5 rounded-sm bg-[#14213d] px-4 py-2 text-xs font-semibold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[#E5DFD5] border-y border-[#E5DFD5] bg-white">
          {shown.map((article) => {
            const isRead = readUrls.has(article.url);
            const isBookmarked = bookmarkedUrls.has(article.url);
            const inQueue = queueUrls.has(article.url);

            return (
              <div
                key={article.id}
                className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-[#FBF9F5] md:flex-row md:items-start md:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5a5f6b]">
                    <span className="font-semibold" style={{ color: TOPIC_COLORS[article.analysis.topic] }}>
                      {article.analysis.topic}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{article.opinion ? 'Opinion' : 'News'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.author}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDisplayDate(article.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{article.analysis.readingMinutes} min</span>
                    {article.changedByUpgrade && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#9b2226] font-medium">
                          Was: {article.legacy.topic}
                        </span>
                      </>
                    )}
                    {isRead && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#1e4d38]">Read</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(article)}
                    className="mt-1.5 block text-left group"
                  >
                    <h2 className="font-serif text-xl font-bold leading-snug text-[#14213d] transition-colors group-hover:text-[#9b2226]">
                      {article.title}
                    </h2>
                  </button>

                  <p className="mt-1.5 line-clamp-2 max-w-3xl text-sm leading-relaxed text-[#5a5f6b]">
                    {article.paras[0]}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 md:pl-4">
                  <span className="mr-2 font-mono text-xs text-[#5a5f6b] tabular-nums">
                    {article.analysis.score.toFixed(1)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(article.url)}
                    title={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-sm border transition-colors ${
                      isBookmarked
                        ? 'border-[#9b2226] bg-[#9b2226] text-white'
                        : 'border-[#E5DFD5] text-[#5a5f6b] hover:border-[#14213d] hover:text-[#14213d]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleQueue(article.url)}
                    title={inQueue ? 'Remove from PDF queue' : 'Add to custom PDF digest'}
                    aria-label={inQueue ? 'Remove from PDF queue' : 'Add to custom PDF digest'}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                      inQueue
                        ? 'border-[#14213d] bg-[#14213d] text-white'
                        : 'border-[#E5DFD5] text-[#14213d] hover:border-[#14213d]'
                    }`}
                  >
                    {inQueue ? <Check className="h-3.5 w-3.5" /> : <FilePlus2 className="h-3.5 w-3.5" />}
                    {inQueue ? 'Queued' : 'Queue'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {visibleCount < filtered.length && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="rounded-sm border border-[#14213d] px-6 py-2.5 text-sm font-medium text-[#14213d] transition-colors hover:bg-[#14213d] hover:text-white"
          >
            Load more articles ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
