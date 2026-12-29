// Round 13, team B: the six liquidity strategies are first-class in the agent market and on the Trade screen.
//  - the market's DEX side lists the six as cards (mark, name, one line, 시작) on the coin picked; the CEX side does not;
//  - 시작 on a card lands on Trade, HSKSwap side, that coin, with the studio open and that strategy picked;
//  - the board under the chart (DEX side) has a "유동성 공급" group with the six, and 시작 there does the same;
//  - on a 390 phone the six are the board's fifth list behind its switch (the panel stays one screen), the market's
//    cards are rows, nothing scrolls sideways, and 시작 opens the studio.
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, close, launch, SEED } from './helpers.mjs';

after(close);

const NAMES = { slowBuy: '조금씩 모으기', dipLadder: '깊을수록 더 사기', crashCatcher: '급락 받기', takeProfit: '오를 때 조금씩 팔기', rangeFees: '좁게 수수료 벌기', wideGrid: '넓게 깔아두기' };
const IDS = Object.keys(NAMES);

async function openAt(viewport, path = '/#trade', storage = {}) {
  const ctx = await (await launch()).newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE + SEED);
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, { 'moa.lang': 'ko', 'moa.level': 'some', ...storage });
  await page.goto('about:blank');
  await page.goto(BASE + path);
  return { page, errors, done: () => ctx.close() };
}
/** Go to a screen the way a person would, in Korean: the sidebar on a desktop, the tab bar on a phone. */
async function go(page, label) {
  await page.locator('.nav-item:visible, .tab:visible').filter({ hasText: label }).first().click();
  await page.waitForFunction((name) => [...document.querySelectorAll('.nav-item, .tab')].some((el) => el.getAttribute('aria-current') === 'page' && el.textContent.includes(name)), label, { timeout: 10_000 });
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
/** The studio is open on HSKSwap, on this coin, with this strategy picked. */
async function studioOn(page, coin, id) {
  await page.locator('.lps').waitFor({ timeout: 30_000 });
  // The first step ("할 일") is done with the strategy's name on it; opened, the strategy is the one ticked.
  const goal = page.locator('.lps-step.done').first();
  await goal.waitFor({ timeout: 10_000 });
  assert.equal((await goal.locator('.lps-step-val').innerText()).trim(), NAMES[id], `${id} is the strategy picked`);
  await goal.locator('.lps-step-head').click();
  await page.locator('.lps-strat[aria-checked="true"]').waitFor({ timeout: 10_000 });
  assert.match(await page.locator('.lps-strat[aria-checked="true"]').innerText(), new RegExp(NAMES[id]));
  assert.equal(await page.locator('.lps-strat[aria-checked="true"]').count(), 1);
  assert.match(await page.locator('.segmented.venue [role=tab][aria-selected="true"]').innerText(), /DEX/, 'the HSKSwap side');
  assert.equal((await page.locator('.market-head .coin-switch [role=tab][aria-selected="true"]').innerText()).trim(), coin, `on ${coin}`);
  assert.match(await page.evaluate(() => location.hash), /^#trade/);
}

describe('the agent market lists the liquidity strategies on its DEX side', () => {
  test('1440x900: six cards (name, one line, 시작) on the coin picked; 시작 opens the studio on Trade with that strategy', async () => {
    const { page, errors, done } = await openAt({ width: 1440, height: 900 }, '/#market');
    const sec = page.locator('.mp-lpsec');
    await sec.waitFor({ timeout: 60_000 });
    assert.match(await sec.locator('.mp-h2').innerText(), /유동성 공급 전략/);
    const cards = sec.locator('.mc.lp[data-lp]');
    assert.equal(await cards.count(), 6);
    assert.deepEqual(await cards.evaluateAll((xs) => xs.map((x) => x.dataset.lp)), IDS);
    for (const id of IDS) {
      const card = sec.locator(`.mc.lp[data-lp="${id}"]`);
      assert.match(await card.locator('.mc-name b').innerText(), new RegExp(NAMES[id]));
      assert.ok((await card.locator('.mc-name small').innerText()).trim().length > 0, 'one plain line');
      assert.equal(await card.locator('button[data-act="lp"]').innerText(), '시작');
      assert.equal(await card.locator('.mc-tags, .pf-vs, .mc-chart').count(), 0, 'no badges, no numbers');
      assert.equal(await card.locator('.face.mark svg').count(), 1, 'its mark');
    }
    // The coin picked is the coin the cards are for.
    await page.locator('.mp-startbar .mp-coins [data-coin="HSK"]').click();
    await page.locator('.mp-lpsec[data-coin="HSK"]').waitFor({ timeout: 10_000 });
    assert.equal(await page.locator('.mp-lpsec .mc.lp[data-coin="HSK"]').count(), 6);
    // The exchange side has its own strategies, not these.
    await page.locator('.mp-startbar .mp-venue [data-venue="cex"]').click();
    await page.locator('.mp-lpsec').waitFor({ state: 'detached', timeout: 10_000 });
    await page.locator('.mp-startbar .mp-venue [data-venue="dex"]').click();
    await page.locator('.mp-lpsec .mc.lp[data-lp="dipLadder"] [data-act="lp"]').click();
    await studioOn(page, 'HSK', 'dipLadder');
    assert.equal(await page.locator('.lps-strat').count(), 6);
    assert.deepEqual(errors, []);
    await done();
  });

  test('the marketplace tab has them too, after the list, until a search or a horizon narrows it', async () => {
    const { page, errors, done } = await openAt({ width: 1440, height: 900 }, '/#market');
    await page.locator('.mp-tabs [data-tab="market"]').click();
    const sec = page.locator('.mp-panel[aria-labelledby="mp-tab-market"] .mp-lpsec');
    await sec.waitFor({ timeout: 60_000 });
    assert.equal(await sec.locator('.mc.lp').count(), 6);
    await page.locator('.mp-tools .mp-coins [data-coin="ETH"], .mp-bar .mp-coins [data-coin="ETH"]').first().click();
    await page.locator('.mp-lpsec[data-coin="ETH"]').waitFor({ timeout: 10_000 });
    await page.fill('#mp-search', 'zzz');
    await sec.waitFor({ state: 'detached', timeout: 10_000 });
    await page.fill('#mp-search', '');
    await page.locator('.mp-lpsec[data-coin="ETH"] .mc.lp[data-lp="takeProfit"] [data-act="lp"]').click();
    await studioOn(page, 'ETH', 'takeProfit');
    assert.deepEqual(errors, []);
    await done();
  });
});

describe('the board under the chart has the six on its DEX side', () => {
  // 1920: the board is wide, three across and two down; 1210 (Moa's column open): the board's narrow layout, two across.
  for (const [w, h, lines] of [[1210, 935, 3], [1920, 1080, 2]]) {
    test(`${w}x${h}: a "유동성 공급" group of six in ${lines} rows; 시작 opens the studio with that strategy`, async () => {
      const { page, errors, done } = await openAt({ width: w, height: h }, '/#trade', { 'moa.venue': 'dex' });
      const lp = page.locator('.hz[data-side="dex"] .hz-lp');
      await lp.waitFor({ timeout: 120_000 });
      assert.equal(await lp.locator('.hz-lp-head').innerText(), '유동성 공급');
      const rows = lp.locator('.hz-lp-row[data-lp]');
      assert.deepEqual(await rows.evaluateAll((xs) => xs.map((x) => x.dataset.lp)), IDS);
      for (const id of IDS) assert.match(await lp.locator(`[data-lp="${id}"] .hz-name`).innerText(), new RegExp(NAMES[id]));
      // Compact: a grid, each row about as tall as an agent's row. (Measured once the page's fonts are in: before that a
      // wider fallback font wraps the lines and every row reads taller than it will be.)
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const tops = await rows.evaluateAll((xs) => [...new Set(xs.map((x) => Math.round(x.getBoundingClientRect().top)))]);
      assert.equal(tops.length, lines, `${lines} rows (${tops})`);
      const box = await lp.boundingBox();
      assert.ok(box.height < 40 + lines * 50, `the group is ${Math.round(box.height)}px tall`);
      assert.equal(await lp.locator('.hz-act:visible').count(), 6, '시작 on every row');
      // Every row's name, line and 시작 stand inside the group.
      const spill = await lp.evaluate((g) => { const b = g.getBoundingClientRect(); return [...g.querySelectorAll('.hz-name, .hz-money, .hz-act')].filter((el) => { const r = el.getBoundingClientRect(); return r.right > b.right + 1 || r.left < b.left - 1; }).length; });
      assert.equal(spill, 0);
      assert.deepEqual([...new Set(await lp.locator('.hz-act').allInnerTexts())], ['시작']);
      // Not on the exchange side of the board.
      await page.locator('.vn-switch [data-venue="cex"]').click();
      await page.locator('.hz[data-side="cex"]').waitFor({ timeout: 10_000 });
      assert.equal(await page.locator('.hz-lp').count(), 0);
      await page.locator('.vn-switch [data-venue="dex"]').click();
      const coin = (await page.locator('.market-head .coin-switch [role=tab][aria-selected="true"]').innerText()).trim();
      await page.locator('.hz-lp [data-lp="rangeFees"] [data-act="lp"]').click();
      await studioOn(page, coin, 'rangeFees');
      assert.ok(await noOverflow(page));
      assert.deepEqual(errors, []);
      await done();
    });
  }
});

describe('a 390 phone', () => {
  test('the board\'s fifth list and the market show the six with no sideways scroll; 시작 opens the studio', async () => {
    const { page, errors, done } = await openAt({ width: 390, height: 844 }, '/#trade', { 'moa.venue': 'dex' });
    // On a phone the six are the board's fifth list, behind the same switch as 장기 · 중기 · 단기 · 추천 조합.
    const lpTab = page.locator('.hz-tabs button[data-tab="lp"]');
    await lpTab.waitFor({ timeout: 120_000 });
    assert.deepEqual(await page.locator('.hz-tabs button').allInnerTexts(), ['장기', '중기', '단기', '추천 조합', '유동성']);
    assert.equal(await page.locator('.hz-lp').isVisible(), false, 'behind the switch until picked');
    const cut = await page.evaluate(() => [...document.querySelectorAll('.hz-tabs button')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent));
    assert.deepEqual(cut, [], 'every list\'s name is whole');
    await lpTab.click();
    const lp = page.locator('.hz-lp');
    await lp.waitFor({ timeout: 10_000 });
    assert.equal(await page.locator('.hz-col:not([hidden])').count(), 0, 'one list at a time');
    assert.equal(await lp.locator('.hz-lp-row').count(), 6);
    assert.equal(await lp.locator('.hz-act:visible').count(), 6, '시작 on every row');
    assert.ok((await page.locator('.tdock').boundingBox()).height <= 844, 'the panel stays one screen tall');
    assert.ok(await noOverflow(page), 'no sideways scroll on the board');
    await go(page, '에이전트 마켓');
    await page.locator('.mp-lpsec').waitFor({ timeout: 60_000 });
    assert.equal(await page.locator('.mp-lpsec .mc.lp').count(), 6);
    await page.locator('.mp-lpsec').scrollIntoViewIfNeeded();
    assert.ok(await noOverflow(page), 'no sideways scroll in the market');
    await go(page, '트레이드');
    await page.locator('.hz-tabs button[data-tab="lp"]').click({ timeout: 120_000 });
    await page.locator('.hz-lp [data-lp="wideGrid"] [data-act="lp"]').click();
    const coin = (await page.locator('.market-head .coin-switch [role=tab][aria-selected="true"]').innerText()).trim();
    await studioOn(page, coin, 'wideGrid');
    assert.ok(await noOverflow(page), 'no sideways scroll in the studio');
    assert.deepEqual(errors, []);
    await done();
  });
});
