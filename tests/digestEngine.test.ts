import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  ALL_TOPICS,
  CORE_TOPICS,
  buildBalancedDigest,
  computeAnalytics,
  dedupeArticles,
  enrichArticles,
  extractVocabularyBank,
  filterArticlesByWindow,
  getReferenceDate,
  runDiagnosticsSuite,
  scoreArticle,
  scoreArticleLegacy,
} from '../src/lib/digestEngine.ts';
import type { RawArticle } from '../src/types/digest.ts';

const articlesPath = path.resolve(process.cwd(), 'data/articles.json');
const rawCorpus = JSON.parse(fs.readFileSync(articlesPath, 'utf-8')) as Record<string, RawArticle>;
const corpus = enrichArticles(rawCorpus);

describe('CSS Digest Engine', () => {
  it('eliminates pronoun "us" false-positive in International Relations', () => {
    const sample: RawArticle = {
      title: 'Citizens ask us to strengthen local school governance',
      author: 'Editorial',
      date: '2026-12-27',
      opinion: true,
      paras: [
        'Every neighborhood urges us to rebuild education, improve healthcare clinics, and protect the rights of women and children through local accountability.',
      ],
    };
    const legacy = scoreArticleLegacy(sample);
    const upgraded = scoreArticle(sample);
    assert.equal(upgraded.topic, 'Governance & Society');
    assert.ok(legacy.hits['International Relations'] >= 2, 'Legacy regex counted pronoun "us"');
  });

  it('recognizes explicit United States foreign policy phrases', () => {
    const sample: RawArticle = {
      title: 'United States deepens bilateral diplomacy at UN summit',
      author: 'Reuters',
      date: '2026-12-27',
      opinion: false,
      paras: [
        'Washington announced a strategic partnership and sanctions review during multilateral foreign policy talks at the United Nations Security Council.',
      ],
    };
    const result = scoreArticle(sample);
    assert.equal(result.topic, 'International Relations');
    assert.ok(result.matchedTerms['International Relations'].length >= 3);
  });

  it('avoids Pakistan Affairs default bias when zero CSS keywords match', () => {
    const sample: RawArticle = {
      title: 'Evening sitar recital celebrates classical acoustics',
      author: 'Arts Desk',
      date: '2026-12-27',
      opinion: false,
      paras: [
        'Audiences gathered beneath lantern-lit arches to listen to improvisational melodies and poetic rhythms performed across three traditional instruments.',
      ],
    };
    assert.equal(scoreArticleLegacy(sample).topic, 'Pakistan Affairs');
    assert.equal(scoreArticle(sample).topic, 'General Affairs');
  });

  it('applies exact +8 opinion and +4 editorial priority bonuses', () => {
    const base: RawArticle = {
      title: 'IMF fiscal review',
      author: 'Staff',
      date: '2026-12-26',
      opinion: false,
      paras: ['Taxation, inflation, exports, debt, and budget targets under the economy plan.'],
    };
    const editorial: RawArticle = { ...base, opinion: true, author: 'Editorial' };
    const delta = Number((scoreArticle(editorial).score - scoreArticle(base).score).toFixed(2));
    assert.equal(delta, 12);
  });

  it('deduplicates repeated URLs and normalized titles', () => {
    const subset = corpus.slice(0, 3);
    const input = [subset[0], subset[0], { ...subset[1], url: 'https://duplicate.test/a' }, subset[2]];
    const out = dedupeArticles(input);
    assert.equal(out.length, 3);
  });

  it('builds balanced round-robin weekly digests across papers', () => {
    const digest = buildBalancedDigest(corpus, {
      windowDays: 14,
      maxArticles: 15,
      opinionsOnly: false,
      includeTopics: CORE_TOPICS,
      includeToc: true,
      includeNotesBox: true,
      includeVocab: true,
      editionLabel: 'Unit Test Edition',
    });
    assert.equal(digest.items.length, 15);
    assert.ok(Object.keys(digest.paperCounts).length >= 4);
    assert.ok(digest.estimatedPages >= 4 && digest.estimatedPages <= 30);
  });

  it('respects opinions-only digest filter', () => {
    const digest = buildBalancedDigest(corpus, {
      windowDays: 14,
      maxArticles: 12,
      opinionsOnly: true,
      includeTopics: ALL_TOPICS,
      includeToc: true,
      includeNotesBox: true,
      includeVocab: false,
      editionLabel: 'Opinions Test',
    });
    assert.ok(digest.items.length > 0);
    assert.ok(digest.items.every((a) => a.opinion));
  });

  it('slices 7-day and 14-day rolling windows monotonically', () => {
    const ref = getReferenceDate(corpus);
    const w7 = filterArticlesByWindow(corpus, 7, ref);
    const w14 = filterArticlesByWindow(corpus, 14, ref);
    assert.ok(w7.length > 0);
    assert.ok(w7.length <= w14.length);
  });

  it('extracts unique scholarly vocabulary with real Dawn context sentences', () => {
    const vocab = extractVocabularyBank(corpus, 45);
    assert.ok(vocab.length >= 25);
    const uniqueWords = new Set(vocab.map((v) => v.word));
    assert.equal(uniqueWords.size, vocab.length);
    for (const entry of vocab) {
      assert.ok(entry.word.length >= 8);
      assert.ok(entry.contextSentence.length >= 40);
    }
  });

  it('loads and validates the entire real repository corpus', () => {
    assert.ok(corpus.length >= 400, `Expected >=400 articles, got ${corpus.length}`);
    const stats = computeAnalytics(corpus);
    assert.equal(stats.totalArticles, corpus.length);
    assert.equal(stats.opinionCount + stats.newsCount, corpus.length);
    assert.ok(stats.byDate.length >= 7);
    assert.ok(stats.avgWords > 200);
  });

  it('passes every built-in diagnostics assertion', () => {
    const assertions = runDiagnosticsSuite(corpus);
    const failed = assertions.filter((a) => !a.passed);
    assert.equal(
      failed.length,
      0,
      `Failed assertions: ${failed.map((f) => `${f.id}: ${f.actual}`).join(', ')}`,
    );
  });
});
