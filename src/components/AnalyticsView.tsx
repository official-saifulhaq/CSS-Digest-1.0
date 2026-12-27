import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TOPIC_COLORS } from '../lib/digestEngine';
import type { AnalyticsSummary, EnrichedArticle, TopicName } from '../types/digest';

interface AnalyticsViewProps {
  analytics: AnalyticsSummary;
  articles: EnrichedArticle[];
  readUrls: Set<string>;
  bookmarkedUrls: Set<string>;
  quizHistoryCount: number;
  onSelectPaper: (topic: TopicName) => void;
}

export function AnalyticsView({
  analytics,
  articles,
  readUrls,
  bookmarkedUrls,
  quizHistoryCount,
  onSelectPaper,
}: AnalyticsViewProps) {
  const opinionPct =
    analytics.totalArticles > 0
      ? Math.round((analytics.opinionCount / analytics.totalArticles) * 100)
      : 0;

  const readByPaper = analytics.byTopic.map((t) => {
    const paperArticles = articles.filter((a) => a.analysis.topic === t.topic);
    const read = paperArticles.filter((a) => readUrls.has(a.url)).length;
    return {
      topic: t.topic,
      read,
      total: t.total,
      pct: t.total > 0 ? Math.round((read / t.total) * 100) : 0,
    };
  });

  const reclassifiedPairs = articles.filter((a) => a.changedByUpgrade).slice(0, 8);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#14213d] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-[#5a5f6b] uppercase">
            Corpus Visual Intelligence
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#14213d]">
            Coverage &amp; Study Analytics
          </h1>
        </div>
        <p className="font-mono text-xs text-[#5a5f6b] tabular-nums">
          {analytics.dateMin} to {analytics.dateMax} · {analytics.totalArticles} articles
        </p>
      </div>

      {/* Top Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 border border-[#E5DFD5] bg-white lg:grid-cols-4">
        <div className="border-r border-b border-[#E5DFD5] p-5 lg:border-b-0">
          <p className="text-xs font-medium text-[#5a5f6b]">Opinion Ratio</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#14213d] tabular-nums">
            {opinionPct}%
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            {analytics.opinionCount} op-eds &amp; editorials
          </p>
        </div>

        <div className="border-b border-[#E5DFD5] p-5 lg:border-r lg:border-b-0">
          <p className="text-xs font-medium text-[#5a5f6b]">Reclassified by Upgrade</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#9b2226] tabular-nums">
            {analytics.changedByUpgradeCount}
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            {analytics.legacyDefaultBiasCount} legacy zero-hit defaults fixed
          </p>
        </div>

        <div className="border-r border-[#E5DFD5] p-5">
          <p className="text-xs font-medium text-[#5a5f6b]">Duplicate Titles Flagged</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#14213d] tabular-nums">
            {analytics.duplicateTitlesCount}
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">Auto-deduplicated during PDF build</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#5a5f6b]">Your Study Activity</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#1e4d38] tabular-nums">
            {readUrls.size} read
          </p>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            {bookmarkedUrls.size} saved · {quizHistoryCount} drills completed
          </p>
        </div>
      </div>

      {/* Primary Charts Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Chart 1: Papers Breakdown */}
        <section className="border border-[#E5DFD5] bg-white p-6 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#14213d]">
                Articles by CSS Paper
              </h2>
              <p className="mt-1 text-xs text-[#5a5f6b]">
                Stacked volume of Dawn opinions and news reports. Click any row label below to browse.
              </p>
            </div>
          </div>

          <div className="mt-6 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.byTopic}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD5" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#5a5f6b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#E5DFD5' }}
                />
                <YAxis
                  dataKey="topic"
                  type="category"
                  width={145}
                  tick={{ fill: '#14213d', fontSize: 12 }}
                  axisLine={{ stroke: '#E5DFD5' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBF9F5',
                    border: '1px solid #14213d',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="opinions" stackId="a" name="Opinions" fill="#9b2226" barSize={22} />
                <Bar dataKey="news" stackId="a" name="News" fill="#14213d" barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#E5DFD5] pt-4">
            {analytics.byTopic.map((item) => (
              <button
                key={item.topic}
                type="button"
                onClick={() => onSelectPaper(item.topic)}
                className="text-xs font-medium text-[#14213d] hover:text-[#9b2226] hover:underline"
              >
                {item.topic} ({item.total})
              </button>
            ))}
          </div>
        </section>

        {/* Chart 2: Daily Cadence */}
        <section className="border border-[#E5DFD5] bg-white p-6 lg:col-span-5">
          <h2 className="font-serif text-xl font-bold text-[#14213d]">Daily Feed Ingestion</h2>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            Publication volume captured across the Dawn RSS archive window.
          </p>

          <div className="mt-6 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.byDate} margin={{ top: 4, right: 8, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5a5f6b', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#E5DFD5' }}
                />
                <YAxis
                  tick={{ fill: '#5a5f6b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#E5DFD5' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBF9F5',
                    border: '1px solid #14213d',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="opinions" stackId="d" name="Opinions" fill="#9b2226" />
                <Bar dataKey="news" stackId="d" name="News" fill="#355070" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Secondary Charts Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Top Authors */}
        <section className="border border-[#E5DFD5] bg-white p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-bold text-[#14213d]">Top Contributors &amp; Desks</h2>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            Most frequent bylines in the archived snapshot.
          </p>

          <div className="mt-6 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.topAuthors}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD5" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#5a5f6b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  dataKey="author"
                  type="category"
                  width={130}
                  tick={{ fill: '#181a20', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBF9F5',
                    border: '1px solid #14213d',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" name="Articles" barSize={16}>
                  {analytics.topAuthors.map((entry, idx) => (
                    <Cell
                      key={entry.author}
                      fill={entry.author === 'Editorial' ? '#9b2226' : idx < 4 ? '#14213d' : '#5a5f6b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Article Length Distribution */}
        <section className="border border-[#E5DFD5] bg-white p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-bold text-[#14213d]">Word Count Distribution</h2>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            How article depth spreads across CSS reading sessions (average {analytics.avgWords} words).
          </p>

          <div className="mt-6 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.lengthDistribution}
                margin={{ top: 4, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD5" vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tick={{ fill: '#181a20', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  tick={{ fill: '#5a5f6b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBF9F5',
                    border: '1px solid #14213d',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Articles" fill="#8b5e1a" barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Reading Coverage Table & Sample Reclassifications */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="border border-[#E5DFD5] bg-white p-6 lg:col-span-5">
          <h2 className="font-serif text-xl font-bold text-[#14213d]">Personal Paper Coverage</h2>
          <div className="mt-4 divide-y divide-[#E5DFD5]">
            {readByPaper.map((row) => (
              <div key={row.topic} className="py-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#14213d]">{row.topic}</span>
                  <span className="font-mono text-xs text-[#5a5f6b] tabular-nums">
                    {row.read}/{row.total} ({row.pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-[#EFECE5]">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.max(row.pct, row.read > 0 ? 3 : 0)}%`,
                      backgroundColor: TOPIC_COLORS[row.topic],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-[#E5DFD5] bg-white p-6 lg:col-span-7">
          <h2 className="font-serif text-xl font-bold text-[#14213d]">
            Classifier Upgrade Diff Sample
          </h2>
          <p className="mt-1 text-xs text-[#5a5f6b]">
            Real Dawn articles reassigned after removing the &ldquo;us&rdquo; pronoun bug and adding phrase weights.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#14213d] text-[#5a5f6b]">
                  <th className="py-2 pr-4 font-semibold">Headline</th>
                  <th className="py-2 pr-4 font-semibold whitespace-nowrap">Legacy</th>
                  <th className="py-2 font-semibold whitespace-nowrap">Upgraded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD5]">
                {reclassifiedPairs.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FBF9F5]">
                    <td className="py-2.5 pr-4 font-medium text-[#181a20]">{a.title}</td>
                    <td className="py-2.5 pr-4 text-[#5a5f6b] whitespace-nowrap">{a.legacy.topic}</td>
                    <td
                      className="py-2.5 font-semibold whitespace-nowrap"
                      style={{ color: TOPIC_COLORS[a.analysis.topic] }}
                    >
                      {a.analysis.topic}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
