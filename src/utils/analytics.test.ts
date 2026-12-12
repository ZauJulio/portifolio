import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeProviderCounts,
  normalizeAnalyticsPath,
  formatVisitCount,
  formatCompactReadingTime,
} from './analytics';

test('normalizeAnalyticsPath canonicalizes full URLs, trailing slashes, and hashes', () => {
  assert.equal(normalizeAnalyticsPath('/articles/building-zerowhats/'), '/articles/building-zerowhats');
  assert.equal(normalizeAnalyticsPath('https://zaujulio.com/photography?photo=p1#top'), '/photography?photo=p1');
  assert.equal(normalizeAnalyticsPath('music/track-1'), '/music/track-1');
  assert.equal(normalizeAnalyticsPath('/'), '/');
});

test('mergeProviderCounts merges Google and local counts cleanly', () => {
  const merged = mergeProviderCounts(
    { '/articles/a': 120, '/music/t1': 42 },
    { '/articles/a': 5, '/photography/p1': 3 }
  );

  assert.equal(merged['/articles/a'], 120);
  assert.equal(merged['/music/t1'], 42);
  assert.equal(merged['/photography/p1'], 3);

  // When Google is unavailable (null), local counts still work cleanly
  const googleUnavailable = mergeProviderCounts(null, { '/reviews/1984': 4 });
  assert.equal(googleUnavailable['/reviews/1984'], 4);
});

test('formatVisitCount formats numbers safely for pt and en locales', () => {
  assert.equal(formatVisitCount(0, 'en'), '0');
  assert.equal(formatVisitCount(12, 'pt'), '12');
});

test('formatCompactReadingTime shortens PT and EN reading time labels to X min', () => {
  assert.equal(formatCompactReadingTime('24 min read'), '24 min');
  assert.equal(formatCompactReadingTime('24 min de leitura'), '24 min');
  assert.equal(formatCompactReadingTime('7 min'), '7 min');
});
