import { useEffect, useMemo, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { ArticleReader } from './components/ArticleReader';
import { DiagnosticsView } from './components/DiagnosticsView';
import { DigestBuilderView } from './components/DigestBuilderView';
import { EditionView } from './components/EditionView';
import { ExamLabView } from './components/ExamLabView';
import { Header } from './components/Header';
import { LibraryView } from './components/LibraryView';
import { computeAnalytics } from './lib/digestEngine';
import { loadStudyState, saveStudyState } from './lib/studyStorage';
import type {
  AppView,
  ArticleNotes,
  ArticleQuiz,
  EnrichedArticle,
  TopicName,
  UserStudyState,
  VocabularyEntry,
} from './types/digest';

interface ArchivePdf {
  name: string;
  sizeBytes: number;
  modified: string;
}

interface ArticlesApiResponse {
  articles: EnrichedArticle[];
  vocabulary: VocabularyEntry[];
  state: { done?: string };
  pdfs: ArchivePdf[];
  error?: string;
}

export default function App() {
  const [articles, setArticles] = useState<EnrichedArticle[]>([]);
  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>([]);
  const [pdfs, setPdfs] = useState<ArchivePdf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('edition');
  const [libraryTopic, setLibraryTopic] = useState<TopicName | 'All'>('All');
  const [selectedArticle, setSelectedArticle] = useState<EnrichedArticle | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<ArticleQuiz | null>(null);

  const [fetchingFeeds, setFetchingFeeds] = useState(false);
  const [feedMessage, setFeedMessage] = useState<string | null>(null);

  const [studyState, setStudyState] = useState<UserStudyState>(() => loadStudyState());

  useEffect(() => {
    saveStudyState(studyState);
  }, [studyState]);

  useEffect(() => {
    let active = true;
    fetch('/api/articles')
      .then(async (res) => {
        const data = (await res.json()) as ArticlesApiResponse;
        if (!res.ok) throw new Error(data.error || 'Failed to load repository articles.');
        return data;
      })
      .then((data) => {
        if (!active) return;
        setArticles(data.articles);
        setVocabulary(data.vocabulary);
        setPdfs(data.pdfs || []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to connect to the server.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const analytics = useMemo(() => computeAnalytics(articles), [articles]);
  const readUrls = useMemo(() => new Set(studyState.readUrls), [studyState.readUrls]);
  const bookmarkedUrls = useMemo(() => new Set(studyState.bookmarkedUrls), [studyState.bookmarkedUrls]);
  const queueUrls = useMemo(() => new Set(studyState.digestQueueUrls), [studyState.digestQueueUrls]);

  const handleNavigate = (view: AppView, topicFilter?: TopicName | 'All') => {
    setSelectedArticle(null);
    if (topicFilter !== undefined) {
      setLibraryTopic(topicFilter);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenArticle = (article: EnrichedArticle) => {
    setSelectedArticle(article);
    setStudyState((prev) =>
      prev.readUrls.includes(article.url)
        ? prev
        : { ...prev, readUrls: [...prev.readUrls, article.url] },
    );
  };

  const handleMarkRead = (url: string) => {
    setStudyState((prev) => {
      const exists = prev.readUrls.includes(url);
      return {
        ...prev,
        readUrls: exists ? prev.readUrls.filter((u) => u !== url) : [...prev.readUrls, url],
      };
    });
  };

  const handleToggleBookmark = (url: string) => {
    setStudyState((prev) => {
      const exists = prev.bookmarkedUrls.includes(url);
      return {
        ...prev,
        bookmarkedUrls: exists
          ? prev.bookmarkedUrls.filter((u) => u !== url)
          : [...prev.bookmarkedUrls, url],
      };
    });
  };

  const handleToggleQueue = (url: string) => {
    setStudyState((prev) => {
      const exists = prev.digestQueueUrls.includes(url);
      return {
        ...prev,
        digestQueueUrls: exists
          ? prev.digestQueueUrls.filter((u) => u !== url)
          : [...prev.digestQueueUrls, url],
      };
    });
  };

  const handleSaveNotes = (url: string, notes: ArticleNotes) => {
    setStudyState((prev) => ({
      ...prev,
      savedNotes: { ...prev.savedNotes, [url]: notes },
    }));
  };

  const handleSavePersonalNote = (url: string, text: string) => {
    setStudyState((prev) => ({
      ...prev,
      personalNotes: { ...prev.personalNotes, [url]: text },
    }));
  };

  const handleToggleWordMastery = (word: string, status: 'mastered' | 'review') => {
    setStudyState((prev) => {
      const mastered = prev.masteredWords.filter((w) => w !== word);
      const review = prev.reviewWords.filter((w) => w !== word);
      if (status === 'mastered') mastered.push(word);
      else review.push(word);
      return { ...prev, masteredWords: mastered, reviewWords: review };
    });
  };

  const handleRecordQuizResult = (entry: UserStudyState['quizHistory'][number]) => {
    setStudyState((prev) => ({
      ...prev,
      quizHistory: [entry, ...prev.quizHistory].slice(0, 30),
    }));
  };

  const handleRefreshFeeds = async () => {
    setFetchingFeeds(true);
    setFeedMessage(null);
    try {
      const res = await fetch('/api/fetch-feeds', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        addedCount?: number;
        updatedCount?: number;
        totalArticles?: number;
        articles?: EnrichedArticle[];
        vocabulary?: VocabularyEntry[];
        feedLogs?: { feed: string; status: string; checked: number; message?: string }[];
      };

      if (data.ok && data.articles) {
        setArticles(data.articles);
        if (data.vocabulary) setVocabulary(data.vocabulary);
        setFeedMessage(
          `Synced Dawn feeds: ${data.addedCount ?? 0} new, ${data.updatedCount ?? 0} checked (${data.totalArticles} total).`,
        );
      } else {
        const reason = data.feedLogs?.find((l) => l.status === 'error')?.message || 'Feeds unreachable';
        setFeedMessage(`Could not reach Dawn RSS (${reason}). Showing local repository snapshot.`);
      }
    } catch {
      setFeedMessage('Network error while contacting RSS sync endpoint.');
    } finally {
      setFetchingFeeds(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF9F5]">
        <Header activeView={activeView} onNavigate={handleNavigate} queueCount={0} />
        <main className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
          <div className="h-[340px] w-full animate-pulse border border-[#E5DFD5] bg-[#F3EFE8]" />
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 animate-pulse border border-[#E5DFD5] bg-white" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FBF9F5]">
        <Header activeView={activeView} onNavigate={handleNavigate} queueCount={0} />
        <main className="mx-auto max-w-xl px-6 py-24 text-center">
          <h1 className="font-serif text-3xl font-bold text-[#14213d]">Unable to load archive</h1>
          <p className="mt-3 text-sm text-[#5a5f6b]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-sm bg-[#14213d] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        queueCount={studyState.digestQueueUrls.length}
      />

      <main className="flex-1">
        {selectedArticle ? (
          <ArticleReader
            article={selectedArticle}
            isRead={readUrls.has(selectedArticle.url)}
            isBookmarked={bookmarkedUrls.has(selectedArticle.url)}
            inQueue={queueUrls.has(selectedArticle.url)}
            savedNotes={studyState.savedNotes[selectedArticle.url] || selectedArticle.notes}
            personalNote={studyState.personalNotes[selectedArticle.url] || ''}
            onBack={() => setSelectedArticle(null)}
            onMarkRead={handleMarkRead}
            onToggleBookmark={handleToggleBookmark}
            onToggleQueue={handleToggleQueue}
            onSaveNotes={handleSaveNotes}
            onSavePersonalNote={handleSavePersonalNote}
            onStartQuizWithArticle={(_article, preloadedQuiz) => {
              if (preloadedQuiz) setActiveQuiz(preloadedQuiz);
              setSelectedArticle(null);
              setActiveView('exam');
            }}
          />
        ) : activeView === 'edition' ? (
          <EditionView
            articles={articles}
            analytics={analytics}
            readUrls={readUrls}
            pdfs={pdfs}
            fetchingFeeds={fetchingFeeds}
            feedMessage={feedMessage}
            onRefreshFeeds={() => void handleRefreshFeeds()}
            onOpenArticle={handleOpenArticle}
            onNavigate={handleNavigate}
          />
        ) : activeView === 'library' ? (
          <LibraryView
            key={libraryTopic}
            articles={articles}
            initialTopic={libraryTopic}
            readUrls={readUrls}
            bookmarkedUrls={bookmarkedUrls}
            queueUrls={queueUrls}
            onOpenArticle={handleOpenArticle}
            onToggleBookmark={handleToggleBookmark}
            onToggleQueue={handleToggleQueue}
          />
        ) : activeView === 'analytics' ? (
          <AnalyticsView
            analytics={analytics}
            articles={articles}
            readUrls={readUrls}
            bookmarkedUrls={bookmarkedUrls}
            quizHistoryCount={studyState.quizHistory.length}
            onSelectPaper={(topic) => handleNavigate('library', topic)}
          />
        ) : activeView === 'exam' ? (
          <ExamLabView
            articles={articles}
            vocabulary={vocabulary}
            studyState={studyState}
            activeQuiz={activeQuiz}
            onSetActiveQuiz={setActiveQuiz}
            onRecordQuizResult={handleRecordQuizResult}
            onToggleWordMastery={handleToggleWordMastery}
          />
        ) : activeView === 'builder' ? (
          <DigestBuilderView
            articles={articles}
            vocabulary={vocabulary}
            queueUrls={studyState.digestQueueUrls}
            savedNotes={studyState.savedNotes}
            onClearQueue={() => setStudyState((prev) => ({ ...prev, digestQueueUrls: [] }))}
          />
        ) : (
          <DiagnosticsView articles={articles} />
        )}
      </main>

      <footer className="no-print mt-12 border-t border-[#E5DFD5] bg-[#F3EFE8]/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 py-6 text-xs text-[#5a5f6b] sm:flex-row sm:items-center lg:px-8">
          <p className="font-serif text-sm text-[#14213d]">
            CSS Digest · Prepared for personal CSS exam study from Dawn feeds
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('builder')}
              className="hover:text-[#14213d]"
            >
              Print Weekly PDF
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('diagnostics')}
              className="hover:text-[#14213d]"
            >
              Run Diagnostics
            </button>
            <a
              href="https://github.com/official-saifulhaq/Css-digest"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#14213d]"
            >
              Source Repository
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
