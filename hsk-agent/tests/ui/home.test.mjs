// The home page at the bare address (src/home/):
//  - it is there in both languages, at a desktop's and a phone's width, without an error and no wider than the window;
//  - its doors lead to the app (#market, #trade), Back comes home, and the app's logo leads home;
//  - the glass vault: four scenes, each saying whether the contract lets it through; quick presses lose no coin;
//  - the vault test runs only when pressed, and shows the contract's own answers;
//  - less motion: nothing loops, and the page still works;
//  - when nothing outside answers, the page stands and says so.
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, SIZES, close, launch, noOverflow } from './helpers.mjs';

after(close);

async function home(size, lang = 'en', context = {}, setup) {
  const ctx = await (await launch()).newContext({ viewport: SIZES[size], ...context });
  await ctx.addInitScript((l) => { if (!localStorage.getItem('moa.lang')) localStorage.setItem('moa.lang', l); }, lang);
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

describe('the home page', () => {
  for (const size of ['desktop', 'phone']) for (const lang of ['ko', 'en']) {
    test(`${size}, ${lang}: every part is there, no error, no sideways scroll`, async () => {
      const { page, errors, done } = await home(size, lang);
      assert.match(await page.locator('h1').innerText(), lang === 'ko' ? /돈은 나만 꺼내요/ : /Only you withdraw/);
      assert.equal(await page.evaluate(() => document.documentElement.lang), lang);
      // "not audited" is said on the first screen, not only at the foot
      assert.match(await page.locator('.h-note').innerText(), lang === 'ko' ? /감사 전/ : /Not audited/);
      await through(page);
      for (const part of ['.pb', '.st', '.rg, .rg-none', '.mr', '.fq', '.hp', '.h-foot']) await page.waitForSelector(part, { timeout: 30_000 });
      assert.ok(await noOverflow(page));
      assert.deepEqual(errors, []);
      await done();
    });
  }

  test('its doors open the app, Back comes home, and the app\'s logo leads home', async () => {
    const { page, errors, done } = await home('desktop');
    await page.locator('.h-act .h-cta').click();
    await page.waitForSelector('.app .sidebar', { timeout: 30_000 });
    assert.equal(await page.evaluate(() => location.hash), '#market');
    await page.goBack();
    await page.waitForSelector('.h-hero');
    assert.equal(await page.locator('.app').count(), 0);
    await page.locator('.h-top .h-cta').click();
    await page.waitForSelector('.tdock', { timeout: 60_000 });
    assert.equal(await page.evaluate(() => location.hash), '#trade');
    await page.locator('.sidebar .brand').click();
    await page.waitForSelector('.h-hero');
    assert.deepEqual(errors, []);
    await done();
  });

  test('the phone\'s menu moves within the page and changes the language', async () => {
    const { page, errors, done } = await home('phone');
    await page.locator('.h-burger').click();
    await page.locator('.h-menu button', { hasText: 'Questions' }).click();
    await page.waitForFunction(() => { const r = document.querySelector('#faq').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, null, { timeout: 10_000 });
    await page.locator('.h-burger').click();
    await page.locator('.h-menu button', { hasText: '한국어' }).click();
    assert.match(await page.locator('h1').innerText(), /돈은 나만/);
    assert.equal(await page.evaluate(() => localStorage.getItem('moa.lang')), 'ko');
    assert.deepEqual(errors, []);
    await done();
  });

  test('the glass vault: what passes and what is refused, and quick presses lose no coin', async () => {
    const { page, errors, done } = await home('desktop');
    await page.waitForFunction(() => document.querySelectorAll('.hv-pile .jc').length > 0, null, { timeout: 15_000 });
    const coins = () => page.locator('.hv-pile .jc').count();
    const n = await coins(), button = (i) => page.locator('.hv-pick button').nth(i);
    for (const [i, ok] of [[0, true], [1, false], [2, false], [3, true]]) {
      await button(i).click();
      assert.equal(await button(i).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.hv-says').getAttribute('data-ok'), String(ok));
    }
    for (let i = 0; i < 10; i++) { await button(i % 4).click(); await page.waitForTimeout(150 + i * 140); }
    await button(1).click();
    await page.waitForFunction(() => document.querySelector('.hv-agent').dataset.mood === 'no', null, { timeout: 15_000 });
    await page.waitForFunction(() => document.querySelector('.hv-agent').dataset.mood === 'idle', null, { timeout: 15_000 });
    assert.equal(await coins(), n);
    assert.equal(await page.locator('.hv-stage').getAttribute('data-lid'), null, 'the lid is shut');
    assert.deepEqual(errors, []);
    await done();
  });

  test('the vault test runs when pressed, and the contract\'s answers are shown', async () => {
    const { page, errors, done } = await home('desktop');
    await page.evaluate(() => document.querySelector('#probe').scrollIntoView());
    const go = page.locator('.pb-foot .h-cta');
    await go.waitFor();
    assert.equal(await page.locator('.pb-list button:not([disabled])').count(), 0, 'nothing is tested before the press');
    await go.click();
    await page.waitForSelector('.pb[data-state="done"]', { timeout: 60_000 });
    const got = await page.locator('.pb-list button').evaluateAll((b) => Object.fromEntries(b.map((x) => [x.dataset.id, x.dataset.result])));
    assert.equal(got.withdraw, 'refused');
    assert.ok(!Object.values(got).includes('leak'), JSON.stringify(got));
    assert.match(await page.locator('.pb-answer code').innerText(), /NotOwner/);
    assert.deepEqual(errors, []);
    await done();
  });

  test('less motion: nothing runs on its own, and the scenes still answer', async () => {
    const { page, errors, done } = await home('desktop', 'en', { reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.querySelectorAll('.hv-pile .jc').length > 0, null, { timeout: 15_000 });
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), 0);
    await page.locator('.hv-pick button').nth(1).click();
    assert.equal(await page.locator('.hv-says').getAttribute('data-ok'), 'false');
    assert.deepEqual(errors, []);
    await done();
  });

  test('with no answer from the chain, the server or the exchange, the page stands and claims no money', async () => {
    const { page, errors, done } = await home('desktop', 'en', {}, (p) => p.route((u) => !u.href.startsWith(BASE) || u.pathname.startsWith('/api/'), (r) => r.abort()));
    await page.waitForSelector('.hv-box[data-filled="drawn"]', { timeout: 15_000 });
    assert.doesNotMatch(await page.locator('.hv-label').innerText(), /\$/);
    await through(page);
    await page.locator('.rg-none p', { hasText: 'could not be loaded' }).waitFor({ timeout: 30_000 });
    await page.evaluate(() => document.querySelector('#probe').scrollIntoView());
    await page.locator('.pb-foot .h-cta').click();
    await page.waitForSelector('.pb[data-state="failed"]', { timeout: 60_000 });
    assert.deepEqual(errors, []);
    await done();
  });
});
