import { ArrowRight, CheckCircle2, Loader2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CORE_TOPICS, TOPIC_COLORS } from '../lib/digestEngine';
import type {
  ArticleQuiz,
  EnrichedArticle,
  TopicName,
  UserStudyState,
  VocabularyEntry,
} from '../types/digest';

interface ExamLabViewProps {
  articles: EnrichedArticle[];
  vocabulary: VocabularyEntry[];
  studyState: UserStudyState;
  activeQuiz: ArticleQuiz | null;
  onSetActiveQuiz: (quiz: ArticleQuiz | null) => void;
  onRecordQuizResult: (entry: UserStudyState['quizHistory'][number]) => void;
  onToggleWordMastery: (word: string, status: 'mastered' | 'review') => void;
}

type ExamTab = 'classifier' | 'vocabulary' | 'comprehension';

export function ExamLabView({
  articles,
  vocabulary,
  studyState,
  activeQuiz,
  onSetActiveQuiz,
  onRecordQuizResult,
  onToggleWordMastery,
}: ExamLabViewProps) {
  const [tab, setTab] = useState<ExamTab>(activeQuiz ? 'comprehension' : 'classifier');

  // --- Mode 1: Paper Classification Drill ---
  const drillPool = useMemo(
    () =>
      articles
        .filter((a) => a.analysis.topic !== 'General Affairs' && a.analysis.confidenceMargin >= 0.25)
        .slice(0, 40),
    [articles],
  );
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillChoice, setDrillChoice] = useState<TopicName | null>(null);
  const [drillScore, setDrillScore] = useState({ right: 0, total: 0 });
  const currentDrill = drillPool[drillIdx % Math.max(drillPool.length, 1)];

  const handleDrillPick = (choice: TopicName) => {
    if (!currentDrill || drillChoice !== null) return;
    setDrillChoice(choice);
    const isRight = choice === currentDrill.analysis.topic;
    const nextRight = drillScore.right + (isRight ? 1 : 0);
    const nextTotal = drillScore.total + 1;
    setDrillScore({ right: nextRight, total: nextTotal });
    if (nextTotal > 0 && nextTotal % 5 === 0) {
      onRecordQuizResult({
        id: `cls-${Date.now()}`,
        mode: 'classification',
        title: `Paper Drill (${nextTotal} headlines)`,
        score: nextRight,
        total: nextTotal,
        date: new Date().toISOString().slice(0, 10),
      });
    }
  };

  // --- Mode 2: Vocabulary Flashcards ---
  const [vocabIdx, setVocabIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [definitions, setDefinitions] = useState<Record<string, string>>({});
  const [defLoading, setDefLoading] = useState(false);
  const [defError, setDefError] = useState<string | null>(null);

  const currentWord = vocabulary[vocabIdx % Math.max(vocabulary.length, 1)];
  const masteredSet = useMemo(() => new Set(studyState.masteredWords), [studyState.masteredWords]);

  const handleLoadDefinitionsBatch = async () => {
    const start = Math.floor(vocabIdx / 10) * 10;
    const batch = vocabulary.slice(start, start + 10).filter((v) => !definitions[v.word]);
    if (batch.length === 0) return;

    setDefLoading(true);
    setDefError(null);
    try {
      const res = await fetch('/api/ai/define', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: batch.map((b) => ({ word: b.word, contextSentence: b.contextSentence })),
        }),
      });
      const data = (await res.json()) as {
        definitions?: { word: string; definition: string }[];
        error?: string;
      };
      if (!res.ok || !data.definitions) {
        throw new Error(data.error || 'Could not load definitions.');
      }
      setDefinitions((prev) => {
        const next = { ...prev };
        for (const d of data.definitions!) {
          next[d.word.toLowerCase()] = d.definition;
        }
        return next;
      });
      setRevealed(true);
    } catch (err) {
      setDefError(err instanceof Error ? err.message : 'Failed to load definitions.');
    } finally {
      setDefLoading(false);
    }
  };

  // --- Mode 3: Comprehension MCQ Quiz ---
  const opinionArticles = useMemo(() => articles.filter((a) => a.opinion).slice(0, 25), [articles]);
  const [selectedArticleUrl, setSelectedArticleUrl] = useState(opinionArticles[0]?.url ?? '');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleGenerateQuiz = async () => {
    const article = articles.find((a) => a.url === selectedArticleUrl);
    if (!article) return;
    setQuizLoading(true);
    setQuizError(null);
    setAnswers({});
    setSubmitted(false);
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
        throw new Error(data.error || 'Quiz generation failed.');
      }
      onSetActiveQuiz(data.quiz);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!activeQuiz || submitted) return;
    setSubmitted(true);
    const correctCount = activeQuiz.questions.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    onRecordQuizResult({
      id: `mcq-${Date.now()}`,
      mode: 'comprehension',
      title: activeQuiz.articleTitle,
      score: correctCount,
      total: activeQuiz.questions.length,
      date: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#14213d] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-[#5a5f6b] uppercase">
            Interactive Testing &amp; Revision
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#14213d]">CSS Exam Lab</h1>
        </div>

        <div className="flex items-center gap-1 rounded-sm bg-[#F3EFE8] p-1">
          {(
            [
              ['classifier', 'Paper Drill'],
              ['vocabulary', 'Vocabulary Cards'],
              ['comprehension', 'Article MCQ Quiz'],
            ] as [ExamTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-sm px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-white text-[#14213d] shadow-xs'
                  : 'text-[#5a5f6b] hover:text-[#14213d]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode 1: Paper Classification Drill */}
      {tab === 'classifier' && currentDrill && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="border border-[#E5DFD5] bg-white p-8 lg:col-span-8">
            <div className="flex items-center justify-between text-xs text-[#5a5f6b]">
              <span>
                Headline {drillIdx + 1} of {drillPool.length} ·{' '}
                {currentDrill.opinion ? 'Opinion' : 'News'}
              </span>
              <span className="font-mono tabular-nums text-[#14213d]">
                Score: {drillScore.right} / {drillScore.total}
              </span>
            </div>

            <h2 className="mt-5 font-serif text-2xl font-bold leading-snug text-[#14213d] sm:text-3xl">
              {currentDrill.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#5a5f6b]">
              {currentDrill.paras[0]?.slice(0, 340)}
              {(currentDrill.paras[0]?.length ?? 0) > 340 ? '…' : ''}
            </p>

            <p className="mt-7 text-xs font-semibold tracking-wider text-[#5a5f6b] uppercase">
              Which CSS paper does this article primarily serve?
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CORE_TOPICS.map((topic) => {
                const isSelected = drillChoice === topic;
                const isAnswer = currentDrill.analysis.topic === topic;
                let styleClass =
                  'border-[#E5DFD5] bg-[#FBF9F5] text-[#14213d] hover:border-[#14213d]';
                if (drillChoice !== null) {
                  if (isAnswer) {
                    styleClass = 'border-[#1e4d38] bg-[#1e4d38]/10 text-[#1e4d38] font-semibold';
                  } else if (isSelected && !isAnswer) {
                    styleClass = 'border-[#9b2226] bg-[#9b2226]/10 text-[#9b2226]';
                  } else {
                    styleClass = 'border-[#E5DFD5] bg-white text-[#8c919b]';
                  }
                }

                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => handleDrillPick(topic)}
                    disabled={drillChoice !== null}
                    className={`flex items-center justify-between rounded-sm border px-4 py-3 text-left text-sm transition-colors ${styleClass}`}
                  >
                    <span>{topic}</span>
                    {drillChoice !== null && isAnswer && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    {drillChoice !== null && isSelected && !isAnswer && (
                      <XCircle className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {drillChoice !== null && (
              <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#E5DFD5] pt-5 sm:flex-row sm:items-center">
                <div className="text-xs leading-relaxed text-[#181a20]">
                  <p className="font-semibold" style={{ color: TOPIC_COLORS[currentDrill.analysis.topic] }}>
                    Classified as {currentDrill.analysis.topic}
                  </p>
                  <p className="mt-1 text-[#5a5f6b]">
                    Matched terms:{' '}
                    {currentDrill.analysis.matchedTerms[
                      currentDrill.analysis.topic as Exclude<TopicName, 'General Affairs'>
                    ]?.join(', ') || 'General context'}
                    .
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDrillIdx((i) => i + 1);
                    setDrillChoice(null);
                  }}
                  className="inline-flex shrink-0 items-center gap-2 rounded-sm bg-[#14213d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1f3157]"
                >
                  Next Headline
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <aside className="border border-[#E5DFD5] bg-white p-6 lg:col-span-4">
            <h3 className="font-serif text-lg font-bold text-[#14213d]">Recent Practice Log</h3>
            {studyState.quizHistory.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-[#5a5f6b]">
                Complete 5 paper drill headlines or finish an article MCQ quiz to record your scores locally.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#E5DFD5]">
                {studyState.quizHistory.slice(0, 6).map((h) => (
                  <div key={h.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#14213d]">{h.title}</p>
                      <p className="text-[#5a5f6b]">
                        {h.mode} · {h.date}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono font-semibold text-[#9b2226] tabular-nums">
                      {h.score}/{h.total}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Mode 2: Vocabulary Flashcards */}
      {tab === 'vocabulary' && currentWord && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="border border-[#E5DFD5] bg-white p-8 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5a5f6b]">
                <span>
                  Card {vocabIdx + 1} of {vocabulary.length} · {currentWord.topic}
                </span>
                <span className="font-mono tabular-nums">
                  {currentWord.count} occurrences in archive
                </span>
              </div>

              <div className="mt-8 text-center">
                <h2 className="font-serif text-4xl font-bold capitalize text-[#14213d] sm:text-5xl">
                  {currentWord.word}
                </h2>
                <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed italic text-[#5a5f6b]">
                  &ldquo;{currentWord.contextSentence}&rdquo;
                </p>
                <p className="mt-2 text-xs text-[#8c919b]">Source: {currentWord.articleTitle}</p>
              </div>

              <div className="mt-8 border-t border-[#E5DFD5] pt-6 text-center">
                {revealed ? (
                  <div className="mx-auto max-w-xl">
                    <p className="text-xs font-semibold tracking-wider text-[#9b2226] uppercase">
                      Contextual Meaning
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#14213d]">
                      {definitions[currentWord.word] ||
                        'Definition not fetched yet. Click "Fetch Definitions" below to retrieve contextual meanings for this card deck via Gemini.'}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="rounded-sm border border-[#14213d] px-5 py-2 text-xs font-semibold text-[#14213d] hover:bg-[#14213d] hover:text-white"
                  >
                    Reveal Card Back
                  </button>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleWordMastery(currentWord.word, 'review');
                      setVocabIdx((i) => (i + 1) % vocabulary.length);
                      setRevealed(false);
                    }}
                    className="rounded-sm border border-[#9b2226] px-4 py-2 text-xs font-semibold text-[#9b2226] hover:bg-[#9b2226]/5"
                  >
                    Needs Review
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleWordMastery(currentWord.word, 'mastered');
                      setVocabIdx((i) => (i + 1) % vocabulary.length);
                      setRevealed(false);
                    }}
                    className="rounded-sm bg-[#1e4d38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173d2c]"
                  >
                    Mark Mastered
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDefinitionsBatch}
                    disabled={defLoading}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[#14213d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f3157] disabled:opacity-60"
                  >
                    {defLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {defLoading ? 'Loading…' : 'Fetch Definitions'}
                  </button>
                </div>

                {defError && <p className="mt-3 text-xs text-[#9b2226]">{defError}</p>}
              </div>
            </div>
          </div>

          <aside className="border border-[#E5DFD5] bg-white p-6 lg:col-span-4">
            <h3 className="font-serif text-lg font-bold text-[#14213d]">Deck Mastery</h3>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#1e4d38] tabular-nums">
              {masteredSet.size}{' '}
              <span className="text-sm font-normal text-[#5a5f6b]">/ {vocabulary.length} mastered</span>
            </p>
            <div className="mt-3 h-2 w-full bg-[#EFECE5]">
              <div
                className="h-full bg-[#1e4d38]"
                style={{
                  width: `${Math.round((masteredSet.size / Math.max(vocabulary.length, 1)) * 100)}%`,
                }}
              />
            </div>

            <div className="mt-5 max-h-[260px] overflow-y-auto divide-y divide-[#E5DFD5]">
              {vocabulary.slice(0, 20).map((entry, idx) => (
                <button
                  key={entry.word}
                  type="button"
                  onClick={() => {
                    setVocabIdx(idx);
                    setRevealed(Boolean(definitions[entry.word]));
                  }}
                  className="flex w-full items-center justify-between py-2 text-left text-xs hover:bg-[#FBF9F5]"
                >
                  <span
                    className={`capitalize ${idx === vocabIdx ? 'font-bold text-[#9b2226]' : 'text-[#14213d]'}`}
                  >
                    {entry.word}
                  </span>
                  <span className="text-[11px] text-[#5a5f6b]">
                    {masteredSet.has(entry.word) ? 'Mastered' : `${entry.count}x`}
                  </span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Mode 3: Article Comprehension MCQ Quiz */}
      {tab === 'comprehension' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col gap-3 border border-[#E5DFD5] bg-white p-5 sm:flex-row sm:items-center">
            <select
              aria-label="Choose Dawn opinion for quiz"
              value={selectedArticleUrl}
              onChange={(e) => setSelectedArticleUrl(e.target.value)}
              className="flex-1 rounded-sm border border-[#E5DFD5] bg-[#FBF9F5] px-3.5 py-2.5 text-sm text-[#14213d]"
            >
              {opinionArticles.map((a) => (
                <option key={a.url} value={a.url}>
                  [{a.analysis.topic}] {a.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleGenerateQuiz}
              disabled={quizLoading}
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#14213d] px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#1f3157] disabled:opacity-60"
            >
              {quizLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {quizLoading ? 'Generating 5 MCQs…' : 'Generate Quiz'}
            </button>
          </div>

          {quizError && <p className="text-sm text-[#9b2226]">{quizError}</p>}

          {!activeQuiz ? (
            <div className="border border-[#E5DFD5] bg-white px-6 py-16 text-center">
              <p className="font-serif text-xl font-bold text-[#14213d]">
                Ready for a comprehension test?
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5a5f6b]">
                Select any Dawn opinion above to generate 5 grounded multiple-choice questions testing
                facts, central argument, policy nuance, and vocabulary.
              </p>
            </div>
          ) : (
            <div className="border border-[#E5DFD5] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DFD5] pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#9b2226] uppercase">
                    Active Quiz
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-[#14213d]">
                    {activeQuiz.articleTitle}
                  </h2>
                </div>
                {submitted && (
                  <p className="font-mono text-lg font-bold text-[#1e4d38] tabular-nums">
                    Score:{' '}
                    {activeQuiz.questions.reduce(
                      (s, q) => s + (answers[q.id] === q.correctIndex ? 1 : 0),
                      0,
                    )}{' '}
                    / {activeQuiz.questions.length}
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-8">
                {activeQuiz.questions.map((q, qIdx) => {
                  const picked = answers[q.id];
                  return (
                    <div key={q.id} className="border-b border-[#E5DFD5] pb-6 last:border-b-0">
                      <p className="text-xs font-medium text-[#5a5f6b]">
                        Question {qIdx + 1} · {q.skill}
                      </p>
                      <p className="mt-1 font-medium text-[#14213d]">{q.question}</p>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => {
                          const isPicked = picked === oIdx;
                          const isRight = oIdx === q.correctIndex;
                          let cls =
                            'border-[#E5DFD5] bg-[#FBF9F5] text-[#181a20] hover:border-[#14213d]';
                          if (submitted) {
                            if (isRight) cls = 'border-[#1e4d38] bg-[#1e4d38]/10 text-[#1e4d38] font-medium';
                            else if (isPicked && !isRight)
                              cls = 'border-[#9b2226] bg-[#9b2226]/10 text-[#9b2226]';
                          } else if (isPicked) {
                            cls = 'border-[#14213d] bg-[#14213d] text-white';
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                              className={`rounded-sm border px-3.5 py-2.5 text-left text-sm transition-colors ${cls}`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <p className="mt-3 text-xs leading-relaxed text-[#5a5f6b]">
                          <span className="font-semibold text-[#14213d]">Explanation:</span>{' '}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center gap-3">
                {!submitted ? (
                  <button
                    type="button"
                    disabled={Object.keys(answers).length < activeQuiz.questions.length}
                    onClick={handleSubmitQuiz}
                    className="rounded-sm bg-[#9b2226] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#b23236] disabled:opacity-50"
                  >
                    Grade Quiz
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAnswers({});
                      setSubmitted(false);
                    }}
                    className="inline-flex items-center gap-2 rounded-sm border border-[#14213d] px-4 py-2 text-xs font-semibold text-[#14213d]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake Quiz
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
