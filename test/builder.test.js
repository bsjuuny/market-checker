import assert from 'node:assert/strict';
import test from 'node:test';

import { analyzeMarketData } from '../src/logic.js';
import { buildHtml } from '../src/builder.js';

test('수집한 문자열의 태그는 HTML 로 들어가지 않는다', () => {
  const quote = { price: '<img src=x onerror=alert(1)>', rate: '+0.1%' };
  const data = Object.fromEntries(['nasdaq', 'nqFutures', 'sox', 'spx', 'kospi', 'kosdaq', 'eurostoxx', 'dax', 'ftse', 'nikkei', 'hangseng', 'shanghai'].map((k) => [k, quote]));
  Object.assign(data, { exchangeRate: '1,350.00', exchangeChange: '+1.0', wti: '78.5', cnnFearGreed: { score: 50, rating: '<script>x</script>' }, foreignInvestor: null });
  const html = buildHtml(data, analyzeMarketData(data));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('<script>x</script>'));
  assert.ok(html.includes('&lt;img src=x'));
  assert.ok(html.includes('https://bsjuuny2026.mycafe24.com/privacy.html'));
});
