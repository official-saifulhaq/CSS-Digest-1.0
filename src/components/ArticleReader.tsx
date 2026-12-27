import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CORE_TOPICS, TOPIC_COLORS, formatDisplayDate } from '../lib/digestEngine';
import type { ArticleNotes, ArticleQuiz, EnrichedArticle, EssayOutline } from '../types/digest';

interface ArticleReaderProps {
  article: EnrichedArticle;
  isRead: boolean;
  isBookmarked: boolean;
  inQueue: boolean;
  savedNotes?: ArticleNotes;
  personalNote: string;
  onBack: () => void;
  onMarkRead: (url: string) => void;
  onToggleBookmark: (url: string) => void;
  onToggleQueue: (url: string) => void;
  onSaveNotes: (url: string, notes: ArticleNotes) => void;
  onSavePersonalNote: (url: string, text: string) => void;
  onStartQuizWithArticle: (article: EnrichedArticle, preloadedQuiz?: ArticleQuiz) => void;
}

type RailTab = 'analysis' | 'notes' | 'outline';

export function ArticleReader({
  article,
  isRead,
  isBookmarked,
  inQueue,
  savedNotes,
  personalNote,
  onBack,
  onMarkRead,
  onToggleBookmark,
  onToggleQueue,
  onSaveNotes,
  onSavePersonalNote,
  onStartQuizWithArticle,
}: ArticleReaderProps) {
  const [tab, setTab] = useState<RailTab>(savedNotes ? 'notes' : 'analysis');
  const [scrollPct, setScrollPct] = useState(0);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [outlineLoading, setOutlineLoading] = useState(false);
  const [outlineError, setOutlineError] = useState<string | null>(null);
  const [outline, setOutline] = useState<EssayOutline | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setOutline(null);
    setNotesError(null);
    setOutlineError(null);
    setQuizError(null);
  }, [article.url]);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollPct(100);
        return;
      }
      setScrollPct(Math.min(100, Math.round((window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleGenerateNotes = async () => {
    setNotesLoading(true);
    setNotesError(null);
    try {
      const res = await fetch('/api/ai/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: article.title,
          author: article.author,
          topic: article.analysis.topic,
          paras: article.paras,
        }),
      });
      const data = (await res.json()) as { notes?: ArticleNotes; error?: string };
      if (!res.ok || !data.notes) {
        throw new Error(data.error || 'Could not generate exam notes.');
      }
      onSaveNotes(article.url, data.notes);
      setTab('notes');
    } catch (err) {
      setNotesError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setNotesLoading(false);
    }
  };

  const handleGenerateOutline = async () => {
    setOutlineLoading(true);
    setOutlineError(null);
    try {
      const res = await fetch('/api/ai/outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: article.url,
          title: article.title,
          topic: article.analysis.topic,
          paras: article.paras,
        }),
      });
      const data = (await res.json()) as { outline?: EssayOutline; error?: string };
      if (!res.ok || !data.outline) {
        throw new Error(data.error || 'Could not generate essay outline.');
      }
      setOutline(data.outline);
      setTab('outline');
    } catch (err) {
      setOutlineError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setOutlineLoading(false);
    }
  };

  const handleLaunchQuiz = async () => {
    setQuizLoading(true);
    setQuizError(null);
    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: article.url,
          title: article.title,
          topic: article.analysis.topic,
          paras: article.paras,
        }),
      });
      const data = (await res.json()) as { quiz?: ArticleQuiz; error?: string };
      if (!res.ok || !data.quiz) {
        throw new Error(data.error || 'Could not generate quiz.');
      }
      onStartQuizWithArticle(article, data.quiz);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setQuizLoading(false);
    }
  };

  const maxTopicScore = Math.max(...Object.values(article.analysis.topicScores), 1);

  return (
    <div ref={topRef} className="relative">
      {/* Thin editorial reading progress bar */}
      <div className="no-print fixed top-16 right-0 left-0 z-30 h-[2px] bg-[#E5DFD5]">
        <div
          className="h-full bg-[#9b2226] transition-[width] duration-100"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        {/* Top Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD5] pb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#14213d] hover:text-[#9b2226]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onMarkRead(article.url)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isRead
                  ? 'border-[#1e4d38] bg-[#1e4d38] text-white'
                  : 'border-[#E5DFD5] bg-white text-[#14213d] hover:border-[#14213d]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isRead ? 'Marked Read' : 'Mark Read'}
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(article.url)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isBookmarked
                  ? 'border-[#9b2226] bg-[#9b2226] text-white'
                  : 'border-[#E5DFD5] bg-white text-[#14213d] hover:border-[#14213d]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? 'Saved' : 'Bookmark'}
            </button>

            <button
              type="button"
              onClick={() => onToggleQueue(article.url)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                inQueue
                  ? 'border-[#14213d] bg-[#14213d] text-white'
                  : 'border-[#E5DFD5] bg-white text-[#14213d] hover:border-[#14213d]'
              }`}
            >
              {inQueue ? <Check className="h-3.5 w-3.5" /> : <FilePlus2 className="h-3.5 w-3.5" />}
              {inQueue ? 'In PDF Queue' : 'Add to PDF'}
            </button>
          </div>
        </div>

        {/* 70/30 Asymmetric Editorial Reading Layout */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5a5f6b]">
              <span
                className="font-semibold uppercase tracking-wider"
                style={{ color: TOPIC_COLORS[article.analysis.topic] }}
              >
                {article.analysis.topic}
              </span>
              {article.analysis.secondaryTopic && (
                <>
                  <span aria-hidden="true">/</span>
                  <span>{article.analysis.secondaryTopic}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{article.opinion ? 'Opinion' : 'News'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDisplayDate(article.date)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {article.analysis.wordCount} words · {article.analysis.readingMinutes} min read
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-bold leading-[1.15] text-[#14213d] sm:text-5xl">
              {article.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD5] pb-5 text-sm text-[#5a5f6b]">
              <span>By {article.author} · Dawn</span>
              <a
                href={article.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#14213d] hover:text-[#9b2226]"
              >
                Source on Dawn.com
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-8 max-w-prose space-y-5 text-[17px] leading-[1.8] text-[#181a20]">
              {article.paras.map((para, i) => (
                <p key={i} className={i === 0 ? 'editorial-dropcap' : undefined}>
                  {para}
                </p>
              ))}
            </div>

            {/* Generous Personal Note-Taking Space Below Each Article */}
            <section className="mt-14 max-w-prose border border-[#E5DFD5] bg-[#f3f1ec] p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-lg font-bold text-[#14213d]">Personal Notes</h2>
                <span className="text-[11px] text-[#5a5f6b]">Auto-saved locally</span>
              </div>
              <p className="mt-1 text-xs text-[#5a5f6b]">
                Jot down key arguments, statistics, vocabulary, or essay angles from this article.
              </p>
              <textarea
                rows={6}
                value={personalNote}
                onChange={(e) => onSavePersonalNote(article.url, e.target.value)}
                placeholder="Write your notes and takeaways here…"
                className="mt-3 w-full rounded-sm border border-[#d3cdc2] bg-white px-4 py-3 text-sm leading-relaxed text-[#181a20] placeholder:text-[#8c919b] focus:border-[#14213d] focus:outline-none"
              />
            </section>

            {/* Study Action Footer */}
            <div className="mt-8 border-t border-[#E5DFD5] pt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleLaunchQuiz}
                disabled={quizLoading}
                className="inline-flex items-center gap-2 rounded-sm bg-[#9b2226] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#b23236] disabled:opacity-60"
              >
                {quizLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {quizLoading ? 'Building 5-MCQ Quiz…' : 'Take Quiz on This Article'}
              </button>
              {quizError && <p className="text-xs text-[#9b2226]">{quizError}</p>}
            </div>
          </article>

          {/* Margin Companion Rail */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 border border-[#E5DFD5] bg-white">
              <div className="grid grid-cols-3 border-b border-[#E5DFD5] bg-[#F3EFE8] p-1">
                {(
                  [
                    ['analysis', 'Scoring'],
                    ['notes', 'Exam Notes'],
                    ['outline', 'Outline'],
                  ] as [RailTab, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`rounded-sm py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      tab === id ? 'bg-white text-[#14213d] shadow-xs' : 'text-[#5a5f6b] hover:text-[#14213d]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="p-5">
                {tab === 'analysis' && (
                  <div className="space-y-5">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                        Upgraded Classifier Breakdown
                      </p>
                      <div className="mt-3 space-y-3">
                        {CORE_TOPICS.map((topic) => {
                          const val = article.analysis.topicScores[topic];
                          const pct = Math.min(100, Math.round((val / maxTopicScore) * 100));
                          const terms = article.analysis.matchedTerms[topic];
                          return (
                            <div key={topic}>
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-[#181a20]">{topic}</span>
                                <span className="font-mono text-[#5a5f6b] tabular-nums">
                                  {val.toFixed(1)}
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 bg-[#EFECE5]">
                                <div
                                  className="h-full"
                                  style={{ width: `${pct}%`, backgroundColor: TOPIC_COLORS[topic] }}
                                />
                              </div>
                              {terms.length > 0 && (
                                <p className="mt-1 text-[11px] text-[#5a5f6b]">
                                  {terms.join(', ')}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-[#E5DFD5] pt-4 text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="text-[#5a5f6b]">Legacy digest.py paper</span>
                        <span className="font-medium text-[#14213d]">{article.legacy.topic}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5a5f6b]">Upgraded paper</span>
                        <span className="font-semibold text-[#9b2226]">{article.analysis.topic}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5a5f6b]">Opinion / Editorial bonus</span>
                        <span className="font-mono tabular-nums text-[#14213d]">
                          +{article.analysis.opinionBonus + article.analysis.editorialBonus}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5a5f6b]">Total signal score</span>
                        <span className="font-mono font-semibold tabular-nums text-[#14213d]">
                          {article.analysis.score.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5a5f6b]">Lexical richness</span>
                        <span className="font-mono tabular-nums text-[#14213d]">
                          {Math.round(article.analysis.lexicalRichness * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'notes' && (
                  <div className="space-y-4">
                    {!savedNotes ? (
                      <div className="py-4 text-center">
                        <p className="font-serif text-lg font-bold text-[#14213d]">
                          Generate CSS Exam Notes
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-[#5a5f6b]">
                          Replaces the original unconfigured Anthropic call with live server-side
                          analysis producing a summary, 3 essay arguments, a practice question, and
                          4 contextual vocabulary words.
                        </p>
                        <button
                          type="button"
                          onClick={handleGenerateNotes}
                          disabled={notesLoading}
                          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#14213d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1f3157] disabled:opacity-60"
                        >
                          {notesLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          {notesLoading ? 'Generating Notes…' : 'Generate Exam Notes'}
                        </button>
                        {notesError && (
                          <p className="mt-3 text-xs text-[#9b2226]">{notesError}</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4 text-sm">
                        <div>
                          <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Summary
                          </p>
                          <p className="mt-1.5 leading-relaxed text-[#181a20]">{savedNotes.summary}</p>
                        </div>

                        <div className="border-t border-[#E5DFD5] pt-3">
                          <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Key Arguments
                          </p>
                          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[#181a20]">
                            {savedNotes.arguments.map((arg, i) => (
                              <li key={i} className="flex gap-2">
                                <span className="font-mono font-semibold text-[#9b2226]">
                                  {i + 1}.
                                </span>
                                <span>{arg}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="border-t border-[#E5DFD5] pt-3">
                          <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Likely Exam Question
                          </p>
                          <p className="mt-1.5 font-serif italic text-[#14213d]">
                            {savedNotes.question}
                          </p>
                        </div>

                        <div className="border-t border-[#E5DFD5] pt-3">
                          <p className="text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Vocabulary
                          </p>
                          <dl className="mt-2 space-y-2 text-xs">
                            {savedNotes.words.map(([w, m]) => (
                              <div key={w}>
                                <dt className="font-semibold text-[#14213d]">{w}</dt>
                                <dd className="text-[#5a5f6b]">{m}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>

                        <button
                          type="button"
                          onClick={handleGenerateNotes}
                          disabled={notesLoading}
                          className="w-full rounded-sm border border-[#E5DFD5] py-2 text-xs font-medium text-[#14213d] hover:bg-[#F3EFE8] disabled:opacity-60"
                        >
                          {notesLoading ? 'Refreshing…' : 'Regenerate Notes'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {tab === 'outline' && (
                  <div className="space-y-4">
                    {!outline ? (
                      <div className="py-4 text-center">
                        <p className="font-serif text-lg font-bold text-[#14213d]">
                          CSS Essay Outline
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-[#5a5f6b]">
                          Build a thesis statement, 4 structured body pillars grounded in this Dawn
                          article, a counter-argument, and a conclusion hook.
                        </p>
                        <button
                          type="button"
                          onClick={handleGenerateOutline}
                          disabled={outlineLoading}
                          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#14213d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1f3157] disabled:opacity-60"
                        >
                          {outlineLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          {outlineLoading ? 'Building Outline…' : 'Build Essay Outline'}
                        </button>
                        {outlineError && (
                          <p className="mt-3 text-xs text-[#9b2226]">{outlineError}</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4 text-xs leading-relaxed">
                        <div>
                          <p className="text-[11px] font-semibold tracking-wider text-[#9b2226] uppercase">
                            Essay Prompt
                          </p>
                          <p className="mt-1 font-serif text-base font-bold text-[#14213d]">
                            {outline.essayTitle}
                          </p>
                        </div>

                        <div className="border-t border-[#E5DFD5] pt-3">
                          <p className="text-[11px] font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Thesis
                          </p>
                          <p className="mt-1 text-[#181a20]">{outline.thesis}</p>
                        </div>

                        <div className="space-y-3 border-t border-[#E5DFD5] pt-3">
                          {outline.sections.map((sec, idx) => (
                            <div key={idx}>
                              <p className="font-semibold text-[#14213d]">
                                {idx + 1}. {sec.heading}
                              </p>
                              <ul className="mt-1 space-y-1 pl-3 text-[#5a5f6b]">
                                {sec.points.map((pt, j) => (
                                  <li key={j}>• {pt}</li>
                                ))}
                              </ul>
                              <p className="mt-1 italic text-[#1e4d38]">Ref: {sec.evidence}</p>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-[#E5DFD5] pt-3">
                          <p className="text-[11px] font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Counter-argument
                          </p>
                          <p className="mt-1 text-[#181a20]">{outline.counterArgument}</p>
                        </div>

                        <div className="border-t border-[#E5DFD5] pt-3">
                          <p className="text-[11px] font-semibold tracking-wider text-[#5a5f6b] uppercase">
                            Conclusion Hook
                          </p>
                          <p className="mt-1 font-serif italic text-[#14213d]">
                            {outline.conclusionHook}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
