export type TopicName =
  | 'Pakistan Affairs'
  | 'International Relations'
  | 'Economy'
  | 'Governance & Society'
  | 'Environment & Science'
  | 'General Affairs';

export interface ArticleNotes {
  summary: string;
  arguments: string[];
  question: string;
  words: [string, string][];
  generatedAt?: string;
}

export interface RawArticle {
  title: string;
  author: string;
  date: string;
  paras: string[];
  opinion: boolean;
  used?: string;
  notes?: ArticleNotes;
}

export interface ArticleScoreBreakdown {
  topic: TopicName;
  secondaryTopic: TopicName | null;
  score: number;
  confidenceMargin: number;
  topicScores: Record<Exclude<TopicName, 'General Affairs'>, number>;
  matchedTerms: Record<Exclude<TopicName, 'General Affairs'>, string[]>;
  opinionBonus: number;
  editorialBonus: number;
  isEditorial: boolean;
  wordCount: number;
  readingMinutes: number;
  lexicalRichness: number;
}

export interface LegacyScoreResult {
  topic: Exclude<TopicName, 'General Affairs'>;
  score: number;
  hits: Record<Exclude<TopicName, 'General Affairs'>, number>;
}

export interface EnrichedArticle extends RawArticle {
  url: string;
  id: string;
  analysis: ArticleScoreBreakdown;
  legacy: LegacyScoreResult;
  changedByUpgrade: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  skill: 'Fact' | 'Argument' | 'Vocabulary' | 'Policy';
}

export interface ArticleQuiz {
  articleUrl: string;
  articleTitle: string;
  questions: QuizQuestion[];
  generatedAt: string;
}

export interface EssayOutline {
  articleUrl: string;
  essayTitle: string;
  thesis: string;
  sections: {
    heading: string;
    points: string[];
    evidence: string;
  }[];
  counterArgument: string;
  conclusionHook: string;
  generatedAt: string;
}

export interface VocabularyEntry {
  word: string;
  count: number;
  articleTitle: string;
  articleUrl: string;
  topic: TopicName;
  contextSentence: string;
  definition?: string;
}

export interface DigestConfig {
  windowDays: number; // 7, 14, or 365
  maxArticles: number;
  opinionsOnly: boolean;
  includeTopics: TopicName[];
  includeToc: boolean;
  includeNotesBox: boolean;
  includeVocab: boolean;
  editionLabel: string;
  customUrls?: string[];
}

export interface BuiltDigest {
  items: EnrichedArticle[];
  estimatedPages: number;
  paperCounts: Record<string, number>;
  totalWords: number;
  vocabulary: VocabularyEntry[];
}

export interface AnalyticsSummary {
  totalArticles: number;
  opinionCount: number;
  newsCount: number;
  usedCount: number;
  withNotesCount: number;
  avgWords: number;
  totalWords: number;
  dateMin: string;
  dateMax: string;
  byTopic: {
    topic: TopicName;
    total: number;
    opinions: number;
    news: number;
    avgScore: number;
    avgWords: number;
  }[];
  byDate: {
    date: string;
    label: string;
    opinions: number;
    news: number;
    total: number;
  }[];
  topAuthors: {
    author: string;
    total: number;
    opinions: number;
  }[];
  lengthDistribution: {
    bucket: string;
    count: number;
  }[];
  changedByUpgradeCount: number;
  duplicateTitlesCount: number;
  legacyDefaultBiasCount: number;
}

export interface DiagnosticAssertion {
  id: string;
  category: 'Classifier' | 'Pipeline' | 'Vocabulary' | 'Dataset' | 'API';
  name: string;
  passed: boolean;
  durationMs: number;
  expected: string;
  actual: string;
  detail: string;
}

export interface UserStudyState {
  readUrls: string[];
  bookmarkedUrls: string[];
  masteredWords: string[];
  reviewWords: string[];
  savedNotes: Record<string, ArticleNotes>;
  personalNotes: Record<string, string>;
  quizHistory: {
    id: string;
    mode: 'comprehension' | 'classification' | 'vocabulary';
    title: string;
    score: number;
    total: number;
    date: string;
  }[];
  digestQueueUrls: string[];
}

export type AppView = 'edition' | 'library' | 'analytics' | 'exam' | 'diagnostics' | 'builder';
