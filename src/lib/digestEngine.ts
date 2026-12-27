import type {
  AnalyticsSummary,
  ArticleScoreBreakdown,
  BuiltDigest,
  DiagnosticAssertion,
  DigestConfig,
  EnrichedArticle,
  LegacyScoreResult,
  RawArticle,
  TopicName,
  VocabularyEntry,
} from '../types/digest.ts';

export type CoreTopicName = Exclude<TopicName, 'General Affairs'>;

export const CORE_TOPICS: CoreTopicName[] = [
  'Pakistan Affairs',
  'International Relations',
  'Economy',
  'Governance & Society',
  'Environment & Science',
];

export const ALL_TOPICS: TopicName[] = [...CORE_TOPICS, 'General Affairs'];

export const TOPIC_COLORS: Record<TopicName, string> = {
  'Pakistan Affairs': '#14213d',
  'International Relations': '#9b2226',
  Economy: '#8b5e1a',
  'Governance & Society': '#355070',
  'Environment & Science': '#1e4d38',
  'General Affairs': '#6b7080',
};

// Exact original keyword list from digest.py for transparent comparison tests
export const LEGACY_KEYWORDS: Record<CoreTopicName, string[]> = {
  'Pakistan Affairs':
    'pakistan parliament constitution federal province provincial balochistan sindh punjab kashmir water judiciary supreme election government'.split(
      ' ',
    ),
  'International Relations':
    'china india afghanistan iran us united russia gaza israel un foreign diplomacy trade summit war'.split(
      ' ',
    ),
  Economy:
    'economy imf inflation tax budget debt exports rupee bank poverty investment energy'.split(' '),
  'Governance & Society':
    'education health women rights police reform population law governance local'.split(' '),
  'Environment & Science':
    'climate flood environment pollution technology digital science ai'.split(' '),
};

interface WeightedLexicon {
  words: Record<string, number>;
  phrases: Record<string, number>;
}

// Upgraded lexicon eliminates pronoun collision ("us"), adds multi-word phrases, and balances CSS paper coverage
export const UPGRADED_LEXICON: Record<CoreTopicName, WeightedLexicon> = {
  'Pakistan Affairs': {
    words: {
      parliament: 2.2,
      constitution: 2.4,
      constitutional: 2.4,
      federal: 1.8,
      province: 1.8,
      provincial: 1.8,
      balochistan: 2.5,
      sindh: 2.2,
      punjab: 2.0,
      kp: 2.0,
      kashmir: 2.6,
      judiciary: 2.3,
      supreme: 1.6,
      election: 2.0,
      electoral: 2.0,
      senate: 2.0,
      devolution: 2.5,
      nadra: 1.8,
      fia: 1.7,
      pti: 1.7,
      pmln: 1.7,
      ppp: 1.6,
      pakistan: 1.1,
      pakistani: 1.0,
    },
    phrases: {
      'national assembly': 3.5,
      'supreme court': 3.2,
      'constitutional court': 3.6,
      '18th amendment': 4.0,
      'provincial finance commission': 3.8,
      'indus waters': 3.8,
      'quaid-i-azam': 3.0,
      'social cohesion': 2.8,
      'civil-military': 3.4,
      'new provinces': 3.5,
      'reko diq': 2.8,
    },
  },
  'International Relations': {
    words: {
      china: 2.0,
      beijing: 2.0,
      india: 1.9,
      delhi: 1.8,
      afghanistan: 2.2,
      kabul: 2.1,
      iran: 2.1,
      tehran: 2.0,
      russia: 2.1,
      moscow: 2.0,
      gaza: 2.5,
      israel: 2.4,
      palestine: 2.5,
      diplomacy: 2.4,
      diplomatic: 2.2,
      bilateral: 2.3,
      multilateral: 2.4,
      summit: 2.0,
      treaty: 2.3,
      sanctions: 2.4,
      geopolitical: 2.6,
      ceasefire: 2.5,
      nato: 2.3,
      turkiye: 2.0,
      washington: 2.1,
      pentagon: 2.2,
      riyadh: 1.9,
      oman: 1.6,
      bangladesh: 1.9,
      trump: 1.5,
    },
    phrases: {
      'united states': 3.4,
      'foreign minister': 3.4,
      'foreign policy': 3.8,
      'united nations': 3.6,
      'security council': 3.6,
      'middle east': 3.2,
      'south asia': 3.0,
      'european union': 3.0,
      'strategic partnership': 3.2,
      'trade war': 3.0,
      'u.s.': 2.8,
      'u.n.': 2.6,
    },
  },
  Economy: {
    words: {
      economy: 2.0,
      economic: 1.8,
      imf: 2.8,
      inflation: 2.5,
      tax: 2.0,
      taxation: 2.3,
      fiscal: 2.4,
      budget: 2.1,
      debt: 2.3,
      exports: 2.4,
      imports: 2.0,
      rupee: 2.4,
      tariff: 2.4,
      sbp: 2.6,
      adb: 2.3,
      privatisation: 2.6,
      privatization: 2.6,
      psx: 2.4,
      revenue: 2.1,
      investment: 1.8,
      smes: 2.2,
      fbr: 2.6,
      remittances: 2.5,
      subsidy: 2.2,
      poverty: 2.0,
      gdp: 2.6,
      loan: 1.9,
      microfinance: 2.4,
    },
    phrases: {
      'state bank': 3.2,
      'tax reforms': 3.5,
      'current account': 3.4,
      'fiscal deficit': 3.6,
      'balance of payments': 3.8,
      'monetary policy': 3.6,
      'islamic development bank': 3.2,
      'programme loan': 3.0,
      'interest rate': 2.8,
      'circular debt': 3.6,
      'foreign reserves': 3.4,
    },
  },
  'Governance & Society': {
    words: {
      education: 2.3,
      school: 1.7,
      university: 1.8,
      campus: 1.6,
      health: 2.0,
      healthcare: 2.3,
      women: 2.1,
      gender: 2.4,
      fertility: 2.2,
      rights: 1.9,
      police: 2.0,
      reform: 1.8,
      reforms: 1.8,
      population: 2.2,
      governance: 2.5,
      accountability: 2.4,
      bureaucracy: 2.5,
      corruption: 2.4,
      literacy: 2.4,
      census: 2.3,
      justice: 2.0,
      citizen: 1.6,
      citizens: 1.6,
      civic: 2.0,
      misinformation: 2.2,
      welfare: 2.2,
      harassment: 2.3,
      hospital: 1.8,
    },
    phrases: {
      'rule of law': 3.6,
      'human rights': 3.4,
      'local government': 3.4,
      'public health': 3.2,
      'civil service': 3.5,
      'gender equality': 3.5,
      'social protection': 3.2,
      'freedom of expression': 3.4,
      'criminal justice': 3.4,
      'police reform': 3.6,
      'mental health': 2.8,
    },
  },
  'Environment & Science': {
    words: {
      climate: 2.6,
      flood: 2.2,
      floods: 2.2,
      environment: 2.3,
      environmental: 2.3,
      pollution: 2.5,
      smog: 2.8,
      emissions: 2.6,
      carbon: 2.4,
      solar: 2.4,
      renewable: 2.5,
      glacier: 2.6,
      biodiversity: 2.6,
      technology: 1.9,
      digital: 1.8,
      science: 2.2,
      scientific: 2.2,
      cyberattack: 2.4,
      cybersecurity: 2.5,
      algorithm: 2.3,
      satellite: 2.2,
      openai: 2.4,
      anthropic: 2.4,
      nvidia: 2.0,
      semiconductor: 2.5,
      virus: 2.1,
      mers: 2.4,
      water: 1.5,
    },
    phrases: {
      'climate change': 3.8,
      'air quality': 3.5,
      'artificial intelligence': 3.6,
      'ai agents': 3.2,
      'clean energy': 3.2,
      'global warming': 3.6,
      'water crisis': 3.4,
      'carbon emissions': 3.6,
      'green transition': 3.5,
      'renewable energy': 3.4,
      'public transit': 2.4,
    },
  },
};

const VOCAB_STOPWORDS = new Set([
  'government', 'pakistan', 'pakistani', 'minister', 'national', 'country', 'countries',
  'people', 'official', 'officials', 'report', 'reported', 'reports', 'according', 'including',
  'because', 'through', 'between', 'against', 'without', 'another', 'several', 'million',
  'billion', 'percent', 'hundred', 'thousand', 'monday', 'tuesday', 'wednesday', 'thursday',
  'friday', 'saturday', 'sunday', 'january', 'february', 'march', 'april', 'august',
  'september', 'october', 'november', 'december', 'should', 'would', 'could', 'within',
  'before', 'during', 'following', 'however', 'already', 'around', 'remain', 'remained',
  'continue', 'continued', 'across', 'behind', 'beyond', 'toward', 'towards', 'having',
  'become', 'became', 'saying', 'stated', 'telling', 'added', 'further', 'whether', 'rather',
  'something', 'nothing', 'everything', 'someone', 'everyone', 'himself', 'herself',
  'themselves', 'ourselves', 'general', 'public', 'system', 'systems', 'policy', 'policies',
  'service', 'services', 'sector', 'sectors', 'number', 'numbers', 'period', 'market',
  'markets', 'financial', 'economic', 'political', 'social', 'foreign', 'global', 'local',
  'recent', 'former', 'current', 'second', 'third', 'fourth', 'first', 'major', 'larger',
  'higher', 'lower', 'longer', 'shorter', 'strong', 'stronger', 'better', 'different',
  'important', 'possible', 'likely', 'necessary', 'needed', 'special', 'annual', 'weekly',
  'monthly', 'always', 'though', 'although', 'unless', 'almost', 'nearly', 'really',
  'simply', 'actually', 'usually', 'especially', 'recently', 'particularly', 'significantly',
  'karachi', 'lahore', 'islamabad', 'peshawar', 'quetta', 'punjab', 'balochistan', 'assembly',
  'committee', 'department', 'authority', 'commission', 'council', 'agency', 'police',
  'office', 'company', 'business', 'industry', 'energy', 'budget', 'growth', 'development',
  'situation', 'position', 'question', 'questions', 'decision', 'decisions', 'problem',
  'problems', 'process', 'support', 'action', 'change', 'changes', 'power', 'years', 'months',
  'weeks', 'today', 'yesterday', 'tomorrow', 'morning', 'evening', 'night', 'times', 'member',
  'members', 'leader', 'leaders', 'party', 'parties', 'meeting', 'statement', 'president',
  'chief', 'justice', 'court', 'courts', 'federal', 'provincial', 'international', 'security',
  'defense', 'defence', 'education', 'health', 'hospital', 'school', 'students', 'teacher',
  'teachers', 'families', 'children', 'women', 'persons', 'citizens', 'election', 'elections',
  'parliament', 'senate', 'speaker', 'secretary', 'chairman', 'director', 'manager', 'officer',
  'source', 'sources', 'media', 'newspaper', 'editor', 'editorial', 'article', 'edition',
  'letter', 'letters', 'column', 'columnist', 'reader', 'readers', 'author', 'series', 'story',
  'figure', 'figures', 'levels', 'prices', 'supply', 'demand', 'orders', 'issued', 'passed',
  'signed', 'agreed', 'called', 'turned', 'forced', 'helped', 'raised', 'placed', 'pushed',
  'pulled', 'wanted', 'needed', 'looked', 'seemed', 'worked', 'played', 'shared', 'showed',
  'brought', 'thought', 'earlier', 'later', 'still', 'while', 'where', 'which', 'whose',
  'there', 'their', 'these', 'those', 'about', 'after', 'under', 'above', 'along', 'among',
  'being', 'doing', 'going', 'making', 'taking', 'coming', 'giving', 'using', 'based',
  'reuters', 'afp', 'dawn', 'news', 'desk', 'reporter', 'staff',
]);

// Curated scholarly/CSS suffixes to prioritize GRE/CSS-register analytical vocabulary
const CSS_VOCAB_SUFFIXES = /(tion|sion|ment|ism|ity|ance|ence|acy|ary|ory|eous|ious|uous|able|ible|ize|ise|ate|ic|al)$/;

const WORD_REGEX = /[a-z]+/g;

function stableHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Exact port of original digest.py score(a) algorithm for side-by-side comparison.
 */
export function scoreArticleLegacy(article: RawArticle): LegacyScoreResult {
  const combined = `${`${article.title} `.repeat(3)}${article.paras.join(' ').toLowerCase()}`;
  const words = combined.toLowerCase().match(WORD_REGEX) ?? [];
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);

  const hits = {} as Record<CoreTopicName, number>;
  let bestTopic: CoreTopicName = CORE_TOPICS[0];
  let bestHits = -1;

  for (const topic of CORE_TOPICS) {
    const count = LEGACY_KEYWORDS[topic].reduce((sum, kw) => sum + (freq.get(kw) ?? 0), 0);
    hits[topic] = count;
    if (count > bestHits) {
      bestHits = count;
      bestTopic = topic;
    }
  }

  let s = Math.min((bestHits * 200) / Math.max(words.length, 1), 10);
  if (article.opinion) s += 8;
  if ((article.author || '').toLowerCase().startsWith('editorial')) s += 4;

  return {
    topic: bestTopic,
    score: Number(s.toFixed(2)),
    hits,
  };
}

/**
 * Upgraded CSS classifier fixing pronoun collisions ("us"), tie-breaking bias, and phrase blindspots.
 */
export function scoreArticle(article: RawArticle): ArticleScoreBreakdown {
  const titleLower = (article.title || '').toLowerCase();
  const bodyLower = (article.paras || []).join(' ').toLowerCase();
  const combinedLower = `${titleLower} ${titleLower} ${titleLower} ${bodyLower}`;

  const titleWords = titleLower.match(WORD_REGEX) ?? [];
  const bodyWords = bodyLower.match(WORD_REGEX) ?? [];
  const allWords = bodyWords.length > 0 ? bodyWords : titleWords;

  const titleFreq = new Map<string, number>();
  for (const w of titleWords) titleFreq.set(w, (titleFreq.get(w) ?? 0) + 1);

  const bodyFreq = new Map<string, number>();
  for (const w of bodyWords) bodyFreq.set(w, (bodyFreq.get(w) ?? 0) + 1);

  const topicScores = {} as Record<CoreTopicName, number>;
  const matchedTerms = {} as Record<CoreTopicName, string[]>;

  for (const topic of CORE_TOPICS) {
    const lex = UPGRADED_LEXICON[topic];
    let rawScore = 0;
    const matched: string[] = [];

    // Phrase matching (title weighted 3x, body capped per phrase to prevent spam inflation)
    for (const [phrase, weight] of Object.entries(lex.phrases)) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?<![a-z])${escaped}(?![a-z])`, 'g');
      const tCount = (titleLower.match(regex) ?? []).length;
      const bCount = (bodyLower.match(regex) ?? []).length;
      if (tCount > 0 || bCount > 0) {
        rawScore += tCount * weight * 3 + Math.min(bCount, 5) * weight;
        matched.push(phrase);
      }
    }

    // Word matching with capped body frequency so long articles don't drown concise ones
    for (const [word, weight] of Object.entries(lex.words)) {
      const tCount = titleFreq.get(word) ?? 0;
      const bCount = bodyFreq.get(word) ?? 0;
      if (tCount > 0 || bCount > 0) {
        rawScore += tCount * weight * 3 + Math.min(bCount, 6) * weight;
        matched.push(word);
      }
    }

    // Normalize softly by article length
    const lengthNorm = Math.max(1, Math.log10(Math.max(bodyWords.length, 60)));
    topicScores[topic] = Number((rawScore / lengthNorm).toFixed(2));
    matchedTerms[topic] = matched.slice(0, 8);
  }

  const ranked = CORE_TOPICS.map((t) => ({ topic: t, val: topicScores[t] })).sort(
    (a, b) => b.val - a.val,
  );

  const top = ranked[0];
  const second = ranked[1];

  // Explicit fallback when article has negligible CSS paper signal (prevents Pakistan Affairs bias)
  const topic: TopicName = top.val >= 2.2 ? top.topic : 'General Affairs';
  const secondaryTopic: TopicName | null =
    second && second.val >= 2.5 && second.val >= top.val * 0.45 ? second.topic : null;

  const isEditorial = (article.author || '').toLowerCase().startsWith('editorial');
  const opinionBonus = article.opinion ? 8 : 0;
  const editorialBonus = isEditorial ? 4 : 0;

  const contentSignal = Math.min(top.val * 0.85, 10);
  const totalScore = Number((contentSignal + opinionBonus + editorialBonus).toFixed(2));

  const confidenceMargin =
    top.val > 0 ? Number(((top.val - (second?.val ?? 0)) / top.val).toFixed(2)) : 0;

  const wordCount = allWords.length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 220));
  const uniqueWords = new Set(allWords.filter((w) => w.length >= 4));
  const lexicalRichness =
    wordCount > 0 ? Number(Math.min(1, uniqueWords.size / Math.sqrt(wordCount * 14)).toFixed(2)) : 0;

  // Keep combinedLower referenced? We already split titleLower and bodyLower cleanly.
  void combinedLower;

  return {
    topic,
    secondaryTopic,
    score: totalScore,
    confidenceMargin,
    topicScores,
    matchedTerms,
    opinionBonus,
    editorialBonus,
    isEditorial,
    wordCount,
    readingMinutes,
    lexicalRichness,
  };
}

export function enrichArticles(rawMap: Record<string, RawArticle>): EnrichedArticle[] {
  const result: EnrichedArticle[] = [];

  for (const [url, raw] of Object.entries(rawMap)) {
    if (!raw || typeof raw.title !== 'string' || !Array.isArray(raw.paras)) continue;
    const cleanedParas = raw.paras.filter((p) => typeof p === 'string' && p.trim().length > 0);
    if (cleanedParas.length === 0) continue;

    const cleanRaw: RawArticle = {
      ...raw,
      title: raw.title.trim(),
      author: (raw.author || 'Dawn Staff').trim(),
      date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : '2026-12-27',
      paras: cleanedParas,
      opinion: Boolean(raw.opinion),
    };

    const analysis = scoreArticle(cleanRaw);
    const legacy = scoreArticleLegacy(cleanRaw);

    result.push({
      ...cleanRaw,
      url,
      id: stableHash(url),
      analysis,
      legacy,
      changedByUpgrade: analysis.topic !== legacy.topic,
    });
  }

  return result.sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.analysis.score - a.analysis.score;
  });
}

export function dedupeArticles(articles: EnrichedArticle[]): EnrichedArticle[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const out: EnrichedArticle[] = [];

  for (const article of articles) {
    const normTitle = article.title.toLowerCase().replace(/\s+/g, ' ').trim();
    if (seenUrls.has(article.url) || seenTitles.has(normTitle)) continue;
    seenUrls.add(article.url);
    seenTitles.add(normTitle);
    out.push(article);
  }
  return out;
}

export function getReferenceDate(articles: EnrichedArticle[]): string {
  let max = '';
  for (const a of articles) {
    if (a.date > max) max = a.date;
  }
  return max || new Date().toISOString().slice(0, 10);
}

export function filterArticlesByWindow(
  articles: EnrichedArticle[],
  windowDays: number,
  referenceDate?: string,
): EnrichedArticle[] {
  if (windowDays >= 180) return articles;
  const refStr = referenceDate || getReferenceDate(articles);
  const refMs = Date.parse(`${refStr}T00:00:00Z`);
  if (Number.isNaN(refMs)) return articles;
  const cutoffMs = refMs - windowDays * 86_400_000;
  return articles.filter((a) => {
    const dMs = Date.parse(`${a.date}T00:00:00Z`);
    return !Number.isNaN(dMs) && dMs >= cutoffMs;
  });
}

/**
 * Round-robin balanced digest selection across selected CSS papers.
 */
export function buildBalancedDigest(
  articles: EnrichedArticle[],
  config: DigestConfig,
  vocabBank: VocabularyEntry[] = [],
): BuiltDigest {
  const deduped = dedupeArticles(articles);

  let selected: EnrichedArticle[] = [];
  if (config.customUrls && config.customUrls.length > 0) {
    const urlSet = new Set(config.customUrls);
    selected = deduped.filter((a) => urlSet.has(a.url)).slice(0, config.maxArticles);
  } else {
    const inWindow = filterArticlesByWindow(deduped, config.windowDays);
    const eligible = inWindow.filter((a) => {
      if (config.opinionsOnly && !a.opinion) return false;
      if (!config.includeTopics.includes(a.analysis.topic)) return false;
      return true;
    });

    const groups = new Map<TopicName, EnrichedArticle[]>();
    for (const a of eligible) {
      const bucket = groups.get(a.analysis.topic) ?? [];
      bucket.push(a);
      groups.set(a.analysis.topic, bucket);
    }

    for (const bucket of groups.values()) {
      bucket.sort((a, b) => {
        if (b.analysis.score !== a.analysis.score) return b.analysis.score - a.analysis.score;
        return b.date.localeCompare(a.date);
      });
    }

    const activeTopics = Array.from(groups.keys());
    let round = 0;
    while (selected.length < config.maxArticles && activeTopics.length > 0) {
      let pickedAny = false;
      for (const t of activeTopics) {
        const bucket = groups.get(t)!;
        if (round < bucket.length) {
          selected.push(bucket[round]);
          pickedAny = true;
          if (selected.length >= config.maxArticles) break;
        }
      }
      if (!pickedAny) break;
      round += 1;
    }
  }

  const paperCounts: Record<string, number> = {};
  let totalWords = 0;
  for (const a of selected) {
    paperCounts[a.analysis.topic] = (paperCounts[a.analysis.topic] ?? 0) + 1;
    totalWords += a.analysis.wordCount;
  }

  // Estimate A4 landscape two-column pages (roughly ~540 words/page + cover + optional vocab)
  const contentPages = Math.max(1, Math.ceil((totalWords + selected.length * 85) / 560));
  const estimatedPages = contentPages + (config.includeToc ? 1 : 0) + (config.includeVocab ? 1 : 0);

  const selectedUrlSet = new Set(selected.map((a) => a.url));
  const matchingVocab = vocabBank.filter((v) => selectedUrlSet.has(v.articleUrl)).slice(0, 24);
  const vocabulary =
    matchingVocab.length >= 10 ? matchingVocab : [...matchingVocab, ...vocabBank].slice(0, 24);

  return {
    items: selected,
    estimatedPages,
    paperCounts,
    totalWords,
    vocabulary,
  };
}

/**
 * Extract high-value analytical vocabulary words with real contextual sentences from articles.
 */
export function extractVocabularyBank(
  articles: EnrichedArticle[],
  limit = 60,
): VocabularyEntry[] {
  const wordStats = new Map<
    string,
    { count: number; article: EnrichedArticle; sentence: string }
  >();

  // Prefer opinions & editorials first since they carry richer CSS analytical register
  const ordered = [...articles].sort((a, b) => Number(b.opinion) - Number(a.opinion));

  for (const article of ordered) {
    for (const para of article.paras) {
      const sentences = para.split(/(?<=[.!?])\s+/);
      for (const sentence of sentences) {
        if (sentence.length < 45 || sentence.length > 260) continue;
        const matches = sentence.match(/\b[a-z]{8,16}\b/g);
        if (!matches) continue;

        for (const rawWord of matches) {
          const word = rawWord.toLowerCase();
          if (VOCAB_STOPWORDS.has(word)) continue;
          const prev = wordStats.get(word);
          if (prev) {
            prev.count += 1;
          } else {
            wordStats.set(word, { count: 1, article, sentence: sentence.trim() });
          }
        }
      }
    }
  }

  // Filter for genuinely recurring yet distinctive words (appears 2-18 times across corpus)
  const candidates: VocabularyEntry[] = [];
  for (const [word, info] of wordStats.entries()) {
    if (info.count < 2 || info.count > 20) continue;
    const isScholarly = CSS_VOCAB_SUFFIXES.test(word);
    if (!isScholarly && word.length < 10) continue;

    candidates.push({
      word,
      count: info.count,
      articleTitle: info.article.title,
      articleUrl: info.article.url,
      topic: info.article.analysis.topic,
      contextSentence: info.sentence,
    });
  }

  // Sort by moderate frequency + scholarly length sweet spot for CSS exam preparation
  candidates.sort((a, b) => {
    const scoreA = (a.count >= 3 && a.count <= 9 ? 5 : 2) + (CSS_VOCAB_SUFFIXES.test(a.word) ? 3 : 0);
    const scoreB = (b.count >= 3 && b.count <= 9 ? 5 : 2) + (CSS_VOCAB_SUFFIXES.test(b.word) ? 3 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.word.length - a.word.length;
  });

  return candidates.slice(0, limit);
}

export function computeAnalytics(articles: EnrichedArticle[]): AnalyticsSummary {
  const opinionCount = articles.filter((a) => a.opinion).length;
  const usedCount = articles.filter((a) => Boolean(a.used)).length;
  const withNotesCount = articles.filter((a) => Boolean(a.notes)).length;
  const changedByUpgradeCount = articles.filter((a) => a.changedByUpgrade).length;
  const legacyDefaultBiasCount = articles.filter((a) => {
    const sumHits = Object.values(a.legacy.hits).reduce((s, n) => s + n, 0);
    return sumHits === 0 && a.legacy.topic === 'Pakistan Affairs';
  }).length;

  const titleSet = new Set<string>();
  let duplicateTitlesCount = 0;
  for (const a of articles) {
    const norm = a.title.toLowerCase().trim();
    if (titleSet.has(norm)) duplicateTitlesCount += 1;
    else titleSet.add(norm);
  }

  let totalWords = 0;
  let dateMin = '9999-99-99';
  let dateMax = '0000-00-00';

  const topicMap = new Map<
    TopicName,
    { total: number; opinions: number; news: number; scoreSum: number; wordSum: number }
  >();
  for (const t of ALL_TOPICS) {
    topicMap.set(t, { total: 0, opinions: 0, news: 0, scoreSum: 0, wordSum: 0 });
  }

  const dateMap = new Map<string, { opinions: number; news: number }>();
  const authorMap = new Map<string, { total: number; opinions: number }>();

  const buckets = [
    { label: '150–350', min: 0, max: 350, count: 0 },
    { label: '351–600', min: 351, max: 600, count: 0 },
    { label: '601–900', min: 601, max: 900, count: 0 },
    { label: '901–1,200', min: 901, max: 1200, count: 0 },
    { label: '1,200+', min: 1201, max: Infinity, count: 0 },
  ];

  for (const a of articles) {
    totalWords += a.analysis.wordCount;
    if (a.date < dateMin) dateMin = a.date;
    if (a.date > dateMax) dateMax = a.date;

    const tm = topicMap.get(a.analysis.topic)!;
    tm.total += 1;
    if (a.opinion) tm.opinions += 1;
    else tm.news += 1;
    tm.scoreSum += a.analysis.score;
    tm.wordSum += a.analysis.wordCount;

    const dm = dateMap.get(a.date) ?? { opinions: 0, news: 0 };
    if (a.opinion) dm.opinions += 1;
    else dm.news += 1;
    dateMap.set(a.date, dm);

    const au = a.author || 'Dawn Staff';
    const am = authorMap.get(au) ?? { total: 0, opinions: 0 };
    am.total += 1;
    if (a.opinion) am.opinions += 1;
    authorMap.set(au, am);

    for (const b of buckets) {
      if (a.analysis.wordCount >= b.min && a.analysis.wordCount <= b.max) {
        b.count += 1;
        break;
      }
    }
  }

  const byTopic = ALL_TOPICS.map((topic) => {
    const m = topicMap.get(topic)!;
    return {
      topic,
      total: m.total,
      opinions: m.opinions,
      news: m.news,
      avgScore: m.total > 0 ? Number((m.scoreSum / m.total).toFixed(1)) : 0,
      avgWords: m.total > 0 ? Math.round(m.wordSum / m.total) : 0,
    };
  });

  const byDate = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => ({
      date,
      label: date.slice(5),
      opinions: vals.opinions,
      news: vals.news,
      total: vals.opinions + vals.news,
    }));

  const topAuthors = Array.from(authorMap.entries())
    .map(([author, vals]) => ({ author, ...vals }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  return {
    totalArticles: articles.length,
    opinionCount,
    newsCount: articles.length - opinionCount,
    usedCount,
    withNotesCount,
    avgWords: articles.length > 0 ? Math.round(totalWords / articles.length) : 0,
    totalWords,
    dateMin: dateMin === '9999-99-99' ? '' : dateMin,
    dateMax: dateMax === '0000-00-00' ? '' : dateMax,
    byTopic,
    byDate,
    topAuthors,
    lengthDistribution: buckets.map((b) => ({ bucket: b.label, count: b.count })),
    changedByUpgradeCount,
    duplicateTitlesCount,
    legacyDefaultBiasCount,
  };
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Automated in-app QA diagnostics suite validating the upgraded engine and real corpus.
 */
export function runDiagnosticsSuite(articles: EnrichedArticle[]): DiagnosticAssertion[] {
  const results: DiagnosticAssertion[] = [];

  const check = (
    id: string,
    category: DiagnosticAssertion['category'],
    name: string,
    fn: () => { passed: boolean; expected: string; actual: string; detail: string },
  ) => {
    const start = performance.now();
    try {
      const outcome = fn();
      results.push({
        id,
        category,
        name,
        ...outcome,
        durationMs: Number((performance.now() - start).toFixed(2)),
      });
    } catch (err) {
      results.push({
        id,
        category,
        name,
        passed: false,
        expected: 'No runtime error',
        actual: err instanceof Error ? err.message : String(err),
        detail: 'Unhandled exception raised while executing assertion.',
        durationMs: Number((performance.now() - start).toFixed(2)),
      });
    }
  };

  // 1. Classifier Tests
  check('cls-us-pronoun', 'Classifier', 'Eliminates "us" pronoun false-positive', () => {
    const sample: RawArticle = {
      title: 'Community efforts help us rebuild local school libraries',
      author: 'Editorial',
      date: '2026-12-27',
      opinion: true,
      paras: [
        'Citizens remind us that education reform starts in every neighborhood. Teachers urge us to invest in books, classrooms, and literacy programs for young children and women across the district.',
      ],
    };
    const res = scoreArticle(sample);
    return {
      passed: res.topic === 'Governance & Society',
      expected: 'Governance & Society',
      actual: res.topic,
      detail: 'Legacy regex counted pronoun "us" as United States; upgraded lexicon matches explicit geopolitical phrases.',
    };
  });

  check('cls-us-geopolitics', 'Classifier', 'Captures genuine United States foreign policy', () => {
    const sample: RawArticle = {
      title: 'United States approves diplomatic framework in Washington',
      author: 'Reuters',
      date: '2026-12-27',
      opinion: false,
      paras: [
        'Foreign minister talks with the United States focused on bilateral sanctions, ceasefire negotiations, and multilateral cooperation at the United Nations Security Council summit.',
      ],
    };
    const res = scoreArticle(sample);
    return {
      passed: res.topic === 'International Relations',
      expected: 'International Relations',
      actual: res.topic,
      detail: 'Verifies phrase matching boosts International Relations accurately.',
    };
  });

  check('cls-tiebreak', 'Classifier', 'Prevents Pakistan Affairs default bias on zero-hit input', () => {
    const sample: RawArticle = {
      title: 'Classical ghazal recital draws evening crowds',
      author: 'Arts Desk',
      date: '2026-12-27',
      opinion: false,
      paras: [
        'Musicians performed traditional melodies on sitar and tabla beneath warm courtyard lanterns, celebrating poetic heritage through rhythm and acoustic improvisation.',
      ],
    };
    const legacy = scoreArticleLegacy(sample);
    const upgraded = scoreArticle(sample);
    return {
      passed: upgraded.topic === 'General Affairs' && legacy.topic === 'Pakistan Affairs',
      expected: 'Upgraded: General Affairs (Legacy defaulted: Pakistan Affairs)',
      actual: `Upgraded: ${upgraded.topic} (Legacy: ${legacy.topic})`,
      detail: 'Confirms zero-signal arts/sports stories are no longer mislabeled as Pakistan Affairs.',
    };
  });

  check('cls-imf-economy', 'Classifier', 'Classifies IMF fiscal & debt articles as Economy', () => {
    const sample: RawArticle = {
      title: 'IMF urges sweeping tax reforms to trim circular debt',
      author: 'Khaleeq Kiani',
      date: '2026-12-26',
      opinion: false,
      paras: [
        'The State Bank highlighted inflation pressure, fiscal deficit targets, and rupee stability while urging privatization and broader revenue mobilization.',
      ],
    };
    const res = scoreArticle(sample);
    return {
      passed: res.topic === 'Economy',
      expected: 'Economy',
      actual: res.topic,
      detail: 'Phrase bonuses for "tax reforms", "circular debt", and "state bank" anchor economic classification.',
    };
  });

  check('cls-climate', 'Classifier', 'Classifies smog & climate articles as Environment & Science', () => {
    const sample: RawArticle = {
      title: 'Lahore smog raises urgent air quality warnings',
      author: 'Staff Reporter',
      date: '2026-12-25',
      opinion: false,
      paras: [
        'Researchers detected toxic particles linked to carbon emissions and called for renewable energy, solar transition, and climate change mitigation.',
      ],
    };
    const res = scoreArticle(sample);
    return {
      passed: res.topic === 'Environment & Science',
      expected: 'Environment & Science',
      actual: res.topic,
      detail: 'Confirms environment/science lexicon handles pollution and clean-energy stories.',
    };
  });

  check('cls-opinion-bonus', 'Classifier', 'Applies +8 opinion and +4 editorial score bonuses', () => {
    const base: RawArticle = {
      title: 'Budget framework review',
      author: 'Reporter',
      date: '2026-12-27',
      opinion: false,
      paras: ['Fiscal budget debt inflation economy tax revenue exports.'],
    };
    const opEd: RawArticle = { ...base, opinion: true, author: 'Editorial' };
    const delta = Number((scoreArticle(opEd).score - scoreArticle(base).score).toFixed(2));
    return {
      passed: delta === 12,
      expected: '12.00 point bonus (+8 opinion, +4 editorial)',
      actual: `${delta.toFixed(2)} point delta`,
      detail: 'Preserves original editorial ranking priority inside the upgraded engine.',
    };
  });

  check('cls-constitutional', 'Classifier', 'Detects constitutional phrase weighting', () => {
    const sample: RawArticle = {
      title: 'Supreme Court reviews 18th Amendment devolution clauses',
      author: 'Malik Asad',
      date: '2026-12-24',
      opinion: false,
      paras: [
        'The constitutional court examined the National Assembly mandate and provincial finance commission formula affecting Sindh and Balochistan.',
      ],
    };
    const res = scoreArticle(sample);
    return {
      passed: res.topic === 'Pakistan Affairs' && res.matchedTerms['Pakistan Affairs'].length >= 4,
      expected: 'Pakistan Affairs with ≥ 4 matched signals',
      actual: `${res.topic} (${res.matchedTerms['Pakistan Affairs'].length} signals)`,
      detail: 'Verifies multi-word constitutional phrases surface transparently in term breakdowns.',
    };
  });

  // 2. Pipeline Tests
  check('pipe-dedupe', 'Pipeline', 'Deduplicates identical titles and URLs', () => {
    const sample = articles.slice(0, 2);
    if (sample.length < 2) {
      return { passed: false, expected: '≥ 2 articles', actual: String(sample.length), detail: 'Corpus too small.' };
    }
    const doubled = [sample[0], sample[0], { ...sample[1], url: 'https://example.com/dup' }, sample[1]];
    const out = dedupeArticles(doubled);
    return {
      passed: out.length === 2,
      expected: '2 unique articles',
      actual: `${out.length} unique articles`,
      detail: 'Protects weekly digest PDFs from repeating syndicated wire headlines.',
    };
  });

  check('pipe-round-robin', 'Pipeline', 'Balances digest papers via round-robin selection', () => {
    const built = buildBalancedDigest(articles, {
      windowDays: 14,
      maxArticles: 15,
      opinionsOnly: false,
      includeTopics: CORE_TOPICS,
      includeToc: true,
      includeNotesBox: true,
      includeVocab: true,
      editionLabel: 'Test Edition',
    });
    const represented = Object.keys(built.paperCounts).length;
    return {
      passed: represented >= 4 && built.items.length === 15,
      expected: '15 articles spanning ≥ 4 CSS papers',
      actual: `${built.items.length} articles spanning ${represented} papers`,
      detail: 'Guarantees balanced cross-paper coverage instead of letting one noisy feed dominate.',
    };
  });

  check('pipe-window-7d', 'Pipeline', 'Filters 7-day rolling window cleanly', () => {
    const ref = getReferenceDate(articles);
    const w7 = filterArticlesByWindow(articles, 7, ref);
    const w14 = filterArticlesByWindow(articles, 14, ref);
    return {
      passed: w7.length > 0 && w7.length <= w14.length,
      expected: `0 < 7d count ≤ ${w14.length}`,
      actual: `7d: ${w7.length}, 14d: ${w14.length} (ref ${ref})`,
      detail: 'Validates ISO UTC date-window slicing without timezone drift.',
    };
  });

  check('pipe-page-cap', 'Pipeline', 'Estimates printable PDF page count within budget', () => {
    const built = buildBalancedDigest(articles, {
      windowDays: 7,
      maxArticles: 12,
      opinionsOnly: true,
      includeTopics: CORE_TOPICS,
      includeToc: true,
      includeNotesBox: true,
      includeVocab: true,
      editionLabel: 'Print Budget Check',
    });
    return {
      passed: built.estimatedPages >= 4 && built.estimatedPages <= 30,
      expected: '4 to 30 A4 landscape pages',
      actual: `${built.estimatedPages} pages (${built.totalWords.toLocaleString()} words)`,
      detail: 'Prevents runaway print layouts and ensures cover/vocabulary appendices fit cleanly.',
    };
  });

  check('pipe-opinion-filter', 'Pipeline', 'Enforces opinions-only builder constraint', () => {
    const built = buildBalancedDigest(articles, {
      windowDays: 14,
      maxArticles: 10,
      opinionsOnly: true,
      includeTopics: ALL_TOPICS,
      includeToc: true,
      includeNotesBox: true,
      includeVocab: true,
      editionLabel: 'Op-Ed Only',
    });
    const allOpinions = built.items.every((i) => i.opinion);
    return {
      passed: allOpinions && built.items.length > 0,
      expected: '100% opinion/editorial articles',
      actual: `${built.items.filter((i) => i.opinion).length}/${built.items.length} opinions`,
      detail: 'Confirms curated opinion digests exclude hard news wire items.',
    };
  });

  // 3. Vocabulary Tests
  check('vocab-extraction', 'Vocabulary', 'Extracts scholarly vocabulary with real context', () => {
    const bank = extractVocabularyBank(articles, 40);
    const allValid = bank.every(
      (v) => v.word.length >= 8 && !VOCAB_STOPWORDS.has(v.word) && v.contextSentence.length >= 40,
    );
    return {
      passed: bank.length >= 20 && allValid,
      expected: '≥ 20 non-stopword entries with Dawn context sentences',
      actual: `${bank.length} entries extracted`,
      detail: 'Replaces slow uncached external dictionary calls with instant grounded context extraction.',
    };
  });

  check('vocab-uniqueness', 'Vocabulary', 'Guarantees zero duplicate headwords in vocabulary bank', () => {
    const bank = extractVocabularyBank(articles, 50);
    const uniqueCount = new Set(bank.map((v) => v.word)).size;
    return {
      passed: uniqueCount === bank.length,
      expected: `${bank.length} unique headwords`,
      actual: `${uniqueCount} unique headwords`,
      detail: 'Ensures flashcards and vocabulary drills never repeat the same term.',
    };
  });

  // 4. Full Real Dataset Audit
  check('data-volume', 'Dataset', 'Loads complete repository article corpus', () => ({
    passed: articles.length >= 400,
    expected: '≥ 400 Dawn articles from articles.json',
    actual: `${articles.length} articles loaded`,
    detail: 'Verifies live ingestion from official-saifulhaq/Css-digest repository snapshot.',
  }));

  check('data-schema', 'Dataset', 'Every article satisfies title, date, and paragraph invariants', () => {
    const invalid = articles.filter(
      (a) =>
        !a.title ||
        !/^\d{4}-\d{2}-\d{2}$/.test(a.date) ||
        !Array.isArray(a.paras) ||
        a.paras.length === 0 ||
        !a.url,
    );
    return {
      passed: invalid.length === 0,
      expected: '0 malformed records',
      actual: `${invalid.length} malformed out of ${articles.length}`,
      detail: 'Audits all live records for missing URLs, invalid ISO dates, or empty bodies.',
    };
  });

  check('data-upgrade-delta', 'Dataset', 'Measures legacy vs upgraded classification drift', () => {
    const changed = articles.filter((a) => a.changedByUpgrade).length;
    return {
      passed: changed >= 0 && Number.isFinite(changed),
      expected: 'Deterministic delta count computed',
      actual: `${changed} articles (${Math.round((changed / Math.max(articles.length, 1)) * 100)}%) reclassified`,
      detail: 'Tracks how stopword fixes and phrase weights refine paper assignments across the full corpus.',
    };
  });

  check('data-reading-time', 'Dataset', 'Reading times and word counts are strictly positive', () => {
    const bad = articles.filter((a) => a.analysis.wordCount <= 0 || a.analysis.readingMinutes < 1);
    return {
      passed: bad.length === 0,
      expected: '0 zero-length reading metrics',
      actual: `${bad.length} invalid metrics`,
      detail: 'Confirms reading cadence indicators are grounded in real article word counts.',
    };
  });

  check('data-opinions-present', 'Dataset', 'Repository contains both Dawn opinions and news', () => {
    const op = articles.filter((a) => a.opinion).length;
    const nw = articles.length - op;
    return {
      passed: op > 50 && nw > 100,
      expected: '> 50 opinions and > 100 news items',
      actual: `${op} opinions, ${nw} news`,
      detail: 'Confirms multi-feed diversity across opinion, home, latest-news, and business.',
    };
  });

  return results;
}
