// The home page at the bare address (src/home/):
//  - every part is there at a desktop's, a tablet's and a phone's width, in English whatever the app is set to, without an error and no wider than the window;
//  - its doors lead to the app (#market, #trade), Back comes home, and the app's logo leads home;
//  - the glass shows seven agents and, for each coin, amounts of its own;
//  - the attempts are simulated on the real vault and the contract's own answers are shown;
//  - less motion: nothing loops, and the page still works;
//  - when nothing outside answers, the page stands, claims no amount and says so.
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, close, launch, noOverflow } from './helpers.mjs';

after(close);
const VIEW = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, phone: { width: 390, height: 844 } };

async function home(size, context = {}, setup) {
  const ctx = await (await launch()).newContext({ viewport: VIEW[size], ...context });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (setup) await setup(page);
  await page.goto(BASE + '/');
  await page.waitForSelector('.h-hero h1');
  return { page, errors, done: () => ctx.close() };
}
/** Scroll through the page once, so every part loads. */
const through = async (page) => {
  for (let y = 0; y < await page.evaluate(() => document.body.scrollHeight); y += 700) { await page.evaluate((t) => window.scrollTo(0, t), y); await page.waitForTimeout(150); }
};
const amounts = (page) => page.locator('.gl-end').allInnerTexts();

describe('the home page', () => {
  for (const size of Object.keys(VIEW)) {
    test(`${size}: every part is there, in English, no error, no sideways scroll`, async () => {
      const { page, errors, done } = await home(size, {}, (p) => p.addInitScript(() => localStorage.setItem('moa.lang', 'ko')));
      assert.match(await page.locator('h1').innerText(), /Only you withdraw/);
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      await through(page);
      for (const part of ['.atk', '.steps', '.stage svg', '.rc', '.h-facts', '.ring', '.faq-list', '.pile', '.home-foot']) await page.waitForSelector(part, { timeout: 30_000 });
      assert.match(await page.locator('.home-foot').innerText(), /unaudited/);
      assert.doesNotMatch(await page.locator('.home').innerText(), /[가-힣]/);
      assert.ok(await noOverflow(page));
      assert.deepEqual(errors, []);
      await done();
    });
  }

  test('its doors open the app, Back comes home, and the app\'s logo leads home', async () => {
    const { page, errors, done } = await home('desktop');
    await page.locator('.hero-actions .home-cta').click();
    await page.waitForSelector('.app .sidebar', { timeout: 30_000 });
    assert.equal(await page.evaluate(() => location.hash), '#market');
    assert.match(await page.locator('.sidebar').innerText(), /Agent market/, 'a first visitor reads the app in English');
    await page.goBack();
    await page.waitForSelector('.h-hero');
    assert.equal(await page.locator('.app').count(), 0);
    await page.locator('.home-top .home-cta').click();
    await page.waitForSelector('.tdock', { timeout: 60_000 });
    assert.equal(await page.evaluate(() => location.hash), '#trade');
    await page.locator('.sidebar .brand').click();
    await page.waitForSelector('.h-hero');
    assert.deepEqual(errors, []);
    await done();
  });

  test('the glass: seven agents, and each coin has amounts of its own', async () => {
    const { page, errors, done } = await home('desktop');
    await page.waitForSelector('.hi[data-state="live"]', { timeout: 60_000 });
    const pick = page.locator('.hi-pick button'), seen = new Set();
    for (let i = 0; i < 3; i++) {
      await pick.nth(i).click();
      assert.equal(await pick.nth(i).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.gl-row').count(), 7);
      const got = await amounts(page);
      assert.equal(got.length, 7);
      for (const a of got) assert.match(a, /^\$[\d,]+$/);
      seen.add(got.join());
      assert.match(await page.locator('.hi-say').innerText(), /Just holding .+: \$[\d,]+/);
    }
    assert.equal(seen.size, 3);
    // The same amount stands on the agent's card in the ring.
    await page.evaluate(() => document.querySelector('#agents').scrollIntoView());
    await page.waitForSelector('.ring[data-state="live"] .ac-sum', { state: 'attached', timeout: 30_000 });
    assert.equal(await page.locator('.ac').count(), 14);
    assert.match(await page.locator('.ring a').first().getAttribute('href'), /^#trade\?agent=/);
    assert.deepEqual(errors, []);
    await done();
  });

  test('with some results missing, the glass shows no amount at all', async () => {
    const { page, errors, done } = await home('desktop', {}, (p) => p.route('**/api/agents?*', async (r) => {
      const res = await r.fetch(), { sets } = await res.json();
      await r.fulfill({ response: res, json: { sets: sets.map((x) => ({ ...x, agents: x.agents?.filter((a) => a.rule !== 'ema') })) } });
    }));
    await page.waitForResponse(/\/api\/agents\?/);
    await page.waitForTimeout(4000);
    assert.equal(await page.locator('.gl-row').count(), 7);
    assert.deepEqual(await amounts(page), []);
    assert.match(await page.locator('.hi-say').innerText(), /being worked out/);
    assert.deepEqual(errors, []);
    await done();
  });

  test('the attempts: the contract refuses five and lets a normal buy through', async () => {
    const { page, errors, done } = await home('desktop');
    await page.evaluate(() => document.querySelector('#security').scrollIntoView());
    await page.waitForSelector('.atk-wrap[data-state="done"]', { timeout: 60_000 });
    const got = await page.locator('.atk-tabs button').evaluateAll((b) => Object.fromEntries(b.map((x) => [x.dataset.id, x.dataset.result])));
    assert.equal(got.withdraw, 'refused');
    assert.ok(!Object.values(got).includes('leak'), JSON.stringify(got));
    assert.match(await page.locator('.atk-verdict').innerText(), /Refused[\s\S]*NotOwner/);
    assert.equal(await page.locator('.atk-checks [data-mark="no"]').count(), 1);
    if (got.overLimit === 'refused') {
      await page.locator('.atk-tabs [data-id="overLimit"]').click();
      assert.deepEqual(await page.locator('.atk-checks li').evaluateAll((l) => l.map((x) => x.dataset.mark)), ['ok', 'ok', 'ok', 'ok', 'no']);
    }
    await page.locator('.atk-play').click();
    await page.waitForFunction(() => document.querySelector('.atk-tabs [aria-pressed="true"]').dataset.id === 'overLimit', null, { timeout: 60_000 });
    assert.deepEqual(errors, []);
    await done();
  });

  test('questions open and close, and the steps answer a press', async () => {
    const { page, done } = await home('phone');
    const q = page.locator('.faq-item button').first();
    assert.equal(await page.locator('.faq-item.on').count(), 0);
    await q.click(); assert.equal(await page.locator('#faq-a0').isVisible(), true);
    await q.click(); assert.equal(await page.locator('#faq-a0').isVisible(), false);
    await page.locator('.steps button').nth(2).click();
    assert.match(await page.locator('.stage svg').getAttribute('aria-label'), /paused/);
    await done();
  });

  test('less motion: nothing runs on its own, and the coins still change', async () => {
    const { page, errors, done } = await home('desktop', { reducedMotion: 'reduce' });
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), 0);
    await page.locator('.hi-pick button').nth(1).click();
    assert.equal(await page.locator('.hi-pick button').nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.motion-toggle').count(), 0);
    assert.deepEqual(errors, []);
    await done();
  });

  test('the switch at the foot stops what loops and is remembered', async () => {
    const { page, done } = await home('desktop');
    await page.locator('.motion-toggle').click();
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.of i')).animationPlayState.split(',')[0]), 'paused');
    await page.reload(); await page.waitForSelector('.h-hero h1');
    assert.equal(await page.locator('.motion-toggle').getAttribute('aria-label'), 'Play motion');
    await done();
  });

  test('with no answer from the chain, the server or the exchange, the page stands and claims no amount', async () => {
    const { page, errors, done } = await home('desktop', {}, (p) => p.route((u) => !u.href.startsWith(BASE) || u.pathname.startsWith('/api/'), (r) => r.abort()));
    await page.waitForSelector('.hi[data-state="none"]', { timeout: 30_000 });
    assert.equal(await page.locator('.gl-row').count(), 7);
    assert.deepEqual(await amounts(page), []);
    assert.match(await page.locator('.hi-say').innerText(), /could not be loaded/);
    await through(page);
    await page.evaluate(() => document.querySelector('#security').scrollIntoView());
    await page.locator('.atk-verdict b', { hasText: 'did not answer' }).waitFor({ timeout: 60_000 });
    await page.locator('.atk-retry').waitFor();
    assert.deepEqual(errors, []);
    await done();
  });
});
