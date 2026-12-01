// The rows under the chart (the three horizon columns, src/Horizons.tsx). Each amount is the stake grown by the
// agent's own result for the period, names are whole on a desktop and a phone, and no agent is marked "recommended"
// (the only recommendation is the mix, in its own column).
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { aiOn, close, firstRow, go, open, settled } from './helpers.mjs';

after(close);

const digits = (s) => Number(s.replace(/[^\d]/g, ''));
/** The rows under the chart (amount and the period's result it is drawn from) and what just holding would be, said once in the bar. */
const readLists = (page) => page.evaluate(() => [{
  hold: document.querySelector('.vn-hold b')?.textContent ?? '',
  holdR: Number(document.querySelector('.vn-hold')?.getAttribute('data-hold')),
  rows: [...document.querySelectorAll('.hz-col .hz-row[data-agent]')].filter((li) => li.querySelector('.hz-money .ct') && !li.classList.contains('ai')).map((li) => ({
    name: li.querySelector('.hz-name')?.textContent ?? '',
    amount: li.querySelector('.hz-money .ct-v')?.textContent ?? '',
    total: Number(li.querySelector('.hz-money')?.getAttribute('data-total')),
    extra: li.querySelectorAll('.hz-money > :not(.ct)').length,
  })),
}]);

describe('the list under the chart', () => {
  for (const [lang, stake] of [['en', 1000], ['ko', 100]]) {
    // changed on purpose: owner's copy sweep. The badges against holding and the line over the list are gone; what
    // they guarded is kept: every amount on screen is the stake grown by the agent's own result for the period, and
    // the one "just holding" chip is the stake grown by holding.
    test(`${lang}: every amount is the stake grown by its own result, and the holding chip by holding's, for every period`, async () => {
      const { page, errors, done } = await open('desktop', '', { 'moa.lang': lang });
      await firstRow(page);
      for (let p = 0; p < 3; p++) {
        await page.locator('.tdock .pf-switch button').nth(p).click();
        await page.waitForTimeout(300);
        await settled(page);   // the amounts have finished travelling to the new period
        const lists = await readLists(page);
        assert.ok(lists.length >= 1 && lists[0].rows.length >= 1, 'the list is there');
        for (const l of lists) {
          assert.ok(Number.isFinite(l.holdR), 'the holding chip carries the result it shows');
          assert.equal(digits(l.hold), Math.round(stake * (1 + l.holdR)), `holding: ${l.hold} is the stake grown by ${l.holdR}`);
          for (const r of l.rows) {
            assert.ok(Number.isFinite(r.total), `${r.name}: the row carries its result`);
            assert.equal(digits(r.amount), Math.round(stake * (1 + r.total)), `${r.name}: ${r.amount} is the stake grown by ${r.total}`);
            assert.equal(r.extra, 0, `${r.name}: nothing beside the amount`);
          }
        }
        assert.equal(await page.locator('.hz .pf-vs, .hz .hz-line').count(), 0, 'no badge and no line over the list');
      }
      assert.deepEqual(errors, []);
      await done();
    });
  }

  test('one tab: no "by horizon" tab, no agent marked "recommended" (only the mix is), and the detail view still opens from a row', async () => {
    const { page, errors, done } = await open('desktop');
    await firstRow(page);
    const tabs = await page.locator('.tdock-tabs [role=tab]').allInnerTexts();
    assert.ok(!tabs.some((x) => /horizon|기간별/i.test(x)), `tabs: ${tabs.join(' | ')}`);
    assert.equal(await page.locator('.hzb, .hzr, .badge.pick').count(), 0);
    // The horizons are columns of the one tab. No row in them is a pick; the recommendation is the mix, in its own column.
    assert.equal(await page.locator('.hz-col:not(.hz-combo)').count(), 3);
    for (const text of await page.locator('.hz-col:not(.hz-combo)').allInnerTexts()) assert.doesNotMatch(text, /\bPick\b|Recommended|추천/);
    assert.match(await page.locator('.hz-combo .hz-head').innerText(), /Recommended mix/);
    await page.locator('.hz-col[data-horizon="long"] .hz-open').first().click();
    await page.waitForSelector('.bt.v2', { timeout: 30_000 });
    assert.deepEqual(errors, []);
    await done();
  });

  for (const size of ['desktop', 'phone']) {
    for (const lang of ['en', 'ko']) {
      test(`${size}, ${lang}: every agent name is whole and no line under it is cut`, async () => {
        const { page, errors, done } = await open(size, '', { 'moa.lang': lang });
        await aiOn(page);
        await page.reload();
        await firstRow(page);
        await page.locator('.hz-row.ai').waitFor({ timeout: 30_000 });
        // On a phone one list shows at a time: each is opened and read.
        // Every list but the mix (round 13: the liquidity strategies are a fifth list on a phone, after the mix).
        const tabs = page.locator('.hz-tabs button:not([data-tab="combo"])');
        const lists = size === 'phone' ? await tabs.count() : 1;
        for (let i = 0; i < lists; i++) {
          if (size === 'phone') await tabs.nth(i).click();
          const cut = await page.evaluate(() => [...document.querySelectorAll('.hz-row .hz-name, .hz-row .hz-money em, .hz-head b, .hz-head small')]
            .filter((el) => el.getClientRects().length && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)).map((el) => el.textContent));
          assert.deepEqual(cut, [], 'nothing is cut');
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
        assert.deepEqual(errors, []);
        await done();
      });
    }
  }

  test('Moa AI has its own row pinned over the columns: what it is, the share it holds, no past results, and Hire opens the sheet', async () => {
    const { page, errors, done } = await open('desktop');
    await aiOn(page);
    await page.reload();
    const ai = page.locator('.hz-row.ai');
    await ai.waitFor({ timeout: 60_000 });
    await firstRow(page);
    // Its own slot (round 9: one place at every size): pinned over the columns, in no column, in view without scrolling.
    assert.equal(await page.locator('.hz-pin .hz-row').first().getAttribute('data-agent'), 'aiPilot-BTC');
    assert.equal(await page.locator('.hz-col .hz-row[data-agent="aiPilot-BTC"]').count(), 0);
    const [aiY, firstY, body] = await Promise.all([ai.boundingBox(), page.locator('.hz-col[data-horizon="long"] .hz-row').first().boundingBox(), page.locator('.tdock-body').boundingBox()]);
    assert.ok(aiY.y + aiY.height <= firstY.y, 'above the first row of the columns');
    assert.ok(aiY.y + aiY.height <= body.y + body.height, 'in view');
    await settled(page);   // the share has finished counting up
    const text = await ai.innerText();
    assert.match(text, /Moa AI/);
    assert.match(await ai.locator('.hz-name').getAttribute('title'), /every 4 hours/);
    // changed on purpose: owner's copy sweep. The row says the share it holds and nothing about a past it has not got.
    assert.doesNotMatch(text, /no past results/);
    assert.match(text, /25%/);
    assert.equal(await ai.locator('.pf-vs.ahead, .pf-vs.behind').count(), 0, 'no result against holding: it has none');
    await ai.locator('.hz-act').click();
    await page.waitForSelector('.modal #hire-budget', { timeout: 10_000 });
    assert.deepEqual(errors, []);
    await done();
  });

  test('without an AI key the row is one calm line with no hire button, and its last recorded decision when there is one', async () => {
    const { page, errors, done } = await open('desktop');
    const ai = page.locator('.hz-row.ai');
    await ai.waitFor({ timeout: 60_000 });   // the row is there once the feed has arrived
    assert.equal(await ai.locator('.hz-act, button[disabled]').count(), 0, 'no hire button, not even a disabled one');
    assert.doesNotMatch(await ai.locator('.hz-money').innerText(), /%/, 'no share: it is not deciding, and it has no record here');
    assert.match(await ai.locator('.hz-money').innerText(), /Resting on this server · no decision on record yet/);
    assert.equal(await ai.locator('.hz-name').getAttribute('title'), null, 'it does not claim to be deciding');
    assert.doesNotMatch(await ai.innerText(), /every 4 hours/);
    assert.deepEqual(errors, []);
    await done();
  });
});

describe('other screens', () => {
  test('My agents shows one invitation to add an agent, not two', async () => {
    const { page, errors, done } = await open('desktop');
    await go(page, 'mine');
    await page.waitForSelector('.mine-page .slot.add', { timeout: 30_000 });
    assert.equal(await page.locator('.slot.add').count(), 1);
    assert.deepEqual(errors, []);
    await done();
  });

  test('fees and risks names the risk of the AI agent and does not call the pick a backtest result', async () => {
    const { page, errors, done } = await open('desktop', '?trust');
    await page.waitForSelector('.trust-page .tr-card.risk', { timeout: 30_000 });
    // Copy sweep (changed on purpose): the budget-and-limits clause is the custody card's, not repeated under risks.
    assert.match(await page.locator('.tr-card.risk').innerText(), /Moa AI .*an AI can be wrong.*no past results/s);
    assert.doesNotMatch(await page.locator('.trust-page').innerText(), /applied to past data/);
    assert.deepEqual(errors, []);
    await done();
  });

  test('in Korean the vault is 금고 on the trust page and in the sidebar', async () => {
    const { page, errors, done } = await open('desktop', '?trust', { 'moa.lang': 'ko' });
    await page.waitForSelector('.trust-page .tr-card.risk', { timeout: 30_000 });
    const text = await page.locator('.app').innerText();
    assert.match(text, /금고/);
    assert.doesNotMatch(text, /볼트/);
    assert.deepEqual(errors, []);
    await done();
  });
});
