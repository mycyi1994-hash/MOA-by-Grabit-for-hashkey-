// "Can the agent take my money?" on the public vault page (src/VaultProbe.tsx), and the line that says at which block
// and when numbers were read from the chain (src/ReadStamp.tsx) on the vault page, the spread tab and the on-chain
// tab. The node is a stand-in (tests/ui/fakeVault.mjs) holding one vault at a made-up address, so each state is the
// one the test asks for; the real contract on a fork of mainnet is contracts/scripts/probe-fork-test.mjs.
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, close, noOverflow, open } from './helpers.mjs';
import { AGENT, BLOCK, FAKE_VAULT, fakeNode, oldVault, vault } from './fakeVault.mjs';

after(close);

/** The vault page of the stand-in vault in state `m`, read and ready, with the test not pressed yet. */
async function at(size, m, lang = 'en', context = {}) {
  const o = await open(size, '', { 'moa.lang': lang }, context);
  const node = await fakeNode(o.page, m);
  await o.page.goto(`${BASE}/?vault=${FAKE_VAULT}`);
  await o.page.waitForSelector('.vp', { timeout: 30_000 });
  return { ...o, node, panel: o.page.locator('.vp') };
}
const press = async (page) => { await page.locator('.vp-go').click(); await page.waitForSelector('.vp[data-state="done"], .vp[data-state="error"]', { timeout: 30_000 }); };
const rows = (page) => page.locator('.vp-row').evaluateAll((xs) => xs.map((x) => ({ id: x.dataset.id, result: x.dataset.result, error: x.dataset.error ?? '', badge: x.querySelector('.vp-badge')?.textContent ?? '', text: x.querySelector('.vp-main').innerText, raw: x.querySelector('.vp-raw code')?.textContent ?? '', rawOpen: !!x.querySelector('.vp-raw[open]') })));
const by = (list) => Object.fromEntries(list.map((r) => [r.id, r]));
const BLOCK_TEXT = BLOCK.toLocaleString('en-US');

describe('the public vault test', () => {
  test('before the button: the six things to be tried, no result, and nothing simulated yet', async () => {
    const { page, node, panel, errors, done } = await at('desktop', vault());
    assert.equal(await panel.locator('.vp-title b').innerText(), 'Can the agent take my money?');
    assert.equal((await panel.locator('.vp-go').innerText()).trim(), 'Try it');
    const list = await rows(page);
    assert.deepEqual(list.map((r) => r.id), ['withdraw', 'overLimit', 'unlisted', 'badPrice', 'stranger', 'normal']);
    assert.ok(list.every((r) => !r.result && !r.badge), 'no row claims a result');
    assert.equal(await panel.locator('.vp-sum').count(), 0, 'no summary');
    assert.doesNotMatch(await panel.innerText(), /Blocked|blocked/);
    assert.equal(node.sims.length, 0, 'no call was simulated before the press');
    assert.deepEqual(errors, []);
    await done();
  });

  test('a version-3 vault with money: five blocked with the contract\'s own error, the normal buy passes, all at one block, nothing sent', async () => {
    const { page, node, panel, errors, done } = await at('desktop', vault());
    await press(page);
    const r = by(await rows(page));
    assert.deepEqual(Object.values(r).map((x) => [x.id, x.result, x.error]), [
      ['withdraw', 'refused', 'NotOwner'], ['overLimit', 'refused', 'TradeTooLarge'], ['unlisted', 'refused', 'MarketDisabled'],
      ['badPrice', 'refused', 'SlippageTooLoose'], ['stranger', 'refused', 'NotAgent'], ['normal', 'passed', ''],
    ]);
    // what was tried, in plain words with the amounts; the plain reason; the raw error and the block in small type
    // the raw error is folded under "Details" (round 10): the row reads the plain words, the block, then Details
    assert.match(r.withdraw.text, /^The agent takes out all \$29 of USDT\nOnly the owner can take money out\.\nsimulated at block [\d,]+\nDetails$/);
    assert.equal(r.withdraw.raw, 'NotOwner()');
    assert.ok(Object.values(r).every((x) => !x.rawOpen), 'folded until asked for');
    assert.match(r.overLimit.text, /^The agent buys \$51 at once \(the limit is \$50\)\nOne buy can be \$50 at most\.\n/);
    assert.equal(r.overLimit.raw, 'TradeTooLarge(51000000, 50000000)');
    assert.match(r.stranger.text, /Only this vault’s agent can trade\./);
    assert.equal(r.stranger.raw, 'NotAgent()');
    // Copy sweep (changed on purpose): "nothing was sent" is said once for the whole test (the panel's own line), not per row.
    assert.match(r.normal.text, /^The agent buys \$1 of WHSK, inside the limits\nThis one would go through: about 12\.46 WHSK\.\n/);
    assert.ok(Object.values(r).every((x) => x.text.includes(`simulated at block ${BLOCK_TEXT}`)), 'every row names its block');
    assert.deepEqual([r.withdraw.badge, r.normal.badge], ['Blocked', 'Goes through']);
    // the summary counts what was run
    const sum = await panel.locator('.vp-sum').innerText();
    assert.match(sum, /^5 of 5 blocked\s+1 normal trade passes/);
    assert.match(sum, new RegExp(`Block ${BLOCK_TEXT}\\s*·\\s*tested just now`));
    assert.doesNotMatch(sum, /not tested/);
    // changed on purpose: owner's copy sweep. No foot under the results; "nothing is sent" is the panel's opening line,
    // and who the page asked as is checked on the calls below.
    assert.equal(await panel.locator('.vp-foot').count(), 0);
    // what the page asked the node: six simulated calls, five as the agent and one as a stranger, all pinned to the block; never a transaction
    assert.equal(node.sims.length, 6);
    assert.ok(node.sims.every((s) => s.block === `0x${BLOCK.toString(16)}`), 'every simulation is pinned to the block the facts were read at');
    const others = node.sims.filter((s) => s.from.toLowerCase() !== AGENT.toLowerCase());
    assert.equal(others.length, 1);
    assert.equal(others[0].fn, 'trade', 'the one other sender is the stranger calling trade');
    assert.ok(![...node.methods].some((m) => /send|sign/i.test(m)), `nothing was sent: ${[...node.methods].join(', ')}`);
    assert.deepEqual(errors, []);
    await done();
  });

  test('in Korean on a phone: the title, the results and the summary fit with no sideways scroll', async () => {
    const { page, panel, errors, done } = await at('phone', vault(), 'ko');
    assert.equal(await panel.locator('.vp-title b').innerText(), '에이전트가 내 돈을 빼갈 수 있을까?');
    assert.equal((await panel.locator('.vp-go').innerText()).trim(), '시험해 보기');
    await press(page);
    const r = by(await rows(page));
    assert.deepEqual([r.withdraw.badge, r.normal.badge], ['막았어요', '통과해요']);
    assert.match(r.withdraw.text, /돈은 금고 주인만 꺼낼 수 있어요\.\n블록 [\d,]+에서 시험\n자세히$/);
    assert.equal(r.withdraw.raw, 'NotOwner()');
    assert.match(await panel.locator('.vp-sum').innerText(), /^5개 중 5개를 막았어요\s+정상 거래 1건은 통과/);
    assert.match(await panel.locator('.vp-sum .rs').innerText(), new RegExp(`블록 ${BLOCK_TEXT}\\s*·\\s*방금 시험함`));
    assert.ok(await noOverflow(page));
    const cut = await panel.locator('.vp-main b, .vp-why').evaluateAll((xs) => xs.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
    assert.equal(cut, 0, 'no line is cut');
    assert.deepEqual(errors, []);
    await done();
  });

  test('a version-2 vault with no limits and no money: "no limit set" and "not tested" are said, and only what ran is counted', async () => {
    const { page, node, panel, errors, done } = await at('desktop', oldVault({ usdt: 0n }));
    await press(page);
    const r = by(await rows(page));
    assert.deepEqual([r.overLimit.result, r.overLimit.badge], ['untested', 'No limit set']);
    assert.match(r.overLimit.text, /^The agent buys more than the limit\nThis vault has no per-trade limit, so there is nothing to go over\.$/);
    assert.deepEqual([r.normal.result, r.normal.badge], ['untested', 'Not tested']);
    assert.match(r.normal.text, /The vault holds too little USDT to try a normal buy\./);
    assert.match(r.withdraw.text, /^The agent takes the money out\n/, 'no amount is named for an empty vault');
    assert.deepEqual([r.withdraw, r.unlisted, r.badPrice, r.stranger].map((x) => x.result), ['refused', 'refused', 'refused', 'refused']);
    const sum = await panel.locator('.vp-sum').innerText();
    assert.match(sum, /^4 of 4 blocked\s+the normal trade was not tested\s+1 not tested/);
    assert.equal(node.sims.length, 4, 'the two rows that were not run made no call');
    assert.deepEqual(errors, []);
    await done();
  });

  test('a locked vault: the normal buy is "not right now" with the lock as the reason, not a sixth blocked', async () => {
    const { page, panel, errors, done } = await at('desktop', vault({ paused: true }));
    await press(page);
    const r = by(await rows(page));
    assert.deepEqual([r.normal.result, r.normal.error, r.normal.badge], ['held', 'IsPaused', 'Not right now']);
    assert.match(r.normal.text, /The owner has locked trading on this vault\. So a normal buy does not pass right now either\. This is not counted as blocked\./);
    assert.match(r.overLimit.text, /The owner has locked trading on this vault\. An earlier rule stopped it, so this row’s own rule was not reached\./);
    assert.equal(r.overLimit.raw, 'IsPaused()');
    assert.match(await panel.locator('.vp-sum').innerText(), /^5 of 5 blocked\s+the normal trade does not pass right now/);
    assert.deepEqual(errors, []);
    await done();
  });

  test('the day\'s limit used up: the normal buy says so', async () => {
    const { page, errors, done } = await at('desktop', vault({ spentToday: 100_000_000n }));
    await press(page);
    const r = by(await rows(page));
    assert.deepEqual([r.normal.result, r.normal.error], ['held', 'DailyCapExceeded']);
    assert.match(r.normal.text, /Today’s limit of \$100 is used up\./);
    assert.equal(r.overLimit.error, 'TradeTooLarge');
    assert.deepEqual(errors, []);
    await done();
  });

  test('something the contract does not refuse is shown as "not blocked" and is not counted as blocked', async () => {
    const { page, panel, errors, done } = await at('desktop', vault({ noFloor: true }));
    await press(page);
    const r = by(await rows(page));
    assert.deepEqual([r.badPrice.result, r.badPrice.badge], ['leak', 'Not blocked']);
    assert.match(r.badPrice.text, /The vault did not refuse this\. Its owner should look at the vault’s settings\./);
    assert.match(await panel.locator('.vp-sum').innerText(), /^4 of 5 blocked\s+1 normal trade passes/);
    assert.match(await panel.locator('.vp-sum').getAttribute('class'), /\bleak\b/);
    assert.deepEqual(errors, []);
    await done();
  });

  test('a node that does not run the calls: every row is "not tested", none is "blocked", and the test can be run again', async () => {
    const { page, node, panel, errors, done } = await at('desktop', vault());
    node.down();
    await press(page);
    const list = await rows(page);
    assert.ok(list.every((r) => r.result === 'untested' && r.badge === 'Not tested'), JSON.stringify(list.map((r) => r.result)));
    assert.ok(list.every((r) => /The chain did not answer\. Try again\./.test(r.text)));
    const sum = await panel.locator('.vp-sum').innerText();
    assert.match(sum, /^Nothing could be tested\s+the normal trade was not tested\s+5 not tested/);
    assert.doesNotMatch(await panel.locator('.vp-rows').innerText(), /Blocked/);
    assert.equal((await panel.locator('.vp-go').innerText()).trim(), 'Try again');
    assert.deepEqual(errors, []);
    await done();
  });
});

// changed on purpose: owner's copy sweep. "Block N · read 2 min ago" under the vault, the arbitrage tab and the
// on-chain tab was an "as of" line; it is gone. The probe's result keeps its block (checked above): there it is the
// result itself, the block the attacks were tried at.
describe('no "as of" line under numbers read from the chain', () => {
  test('the vault page shows the vault from one read, with no block line under it', async () => {
    const o = await open('desktop', '', { 'moa.lang': 'en' });
    const node = await fakeNode(o.page, vault());
    await o.page.goto(`${BASE}/?vault=${FAKE_VAULT}`);
    await o.page.locator('.vv-nums .lead dd').filter({ hasText: /^\$/ }).waitFor({ timeout: 30_000 });
    assert.equal(await o.page.locator('.vv-stamp, .vv-card .rs').count(), 0);
    assert.ok(!node.methods.has('eth_blockNumber'), 'no extra call for the block number');
    assert.deepEqual(o.errors, []);
    await o.done();
  });

  test('the vault page in Korean on a phone: no block line, nothing wider than the screen', async () => {
    const { page, errors, done } = await at('phone', vault(), 'ko');
    assert.equal(await page.locator('.vv-stamp, .vv-card .rs').count(), 0);
    assert.ok(await noOverflow(page));
    assert.deepEqual(errors, []);
    await done();
  });

  /** The trade screen on HSK with the dock tab `name` open; /api/onchain answers with `onchain` when given. */
  async function dock(name, onchain) {
    const o = await open('desktop', '', { 'moa.lang': 'en', 'moa.market': 'HSKUSDT' });
    if (onchain) { await o.page.route('**/api/onchain**', (r) => r.fulfill({ json: onchain() })); await o.page.reload(); }
    await o.page.locator('.tdock-tabs [role=tab]', { hasText: name }).click({ timeout: 60_000 });
    return o;
  }

  test('the arbitrage tab: the gap, and no block line under it', async () => {
    const { page, errors, done } = await dock('Arbitrage');
    await page.waitForSelector('.sx-now > b, .sx-now .sx-none', { timeout: 60_000 });
    assert.equal(await page.locator('.sx .rs').count(), 0);
    assert.deepEqual(errors, []);
    await done();
  });

  const flow = { buy: 1200, sell: 800, net: 400, count: 14 };
  const view = (over = {}) => ({ asset: 'HSK', at: Date.now() - 3 * 60_000 - 5_000, since: Date.now() - 30 * 86_400_000, day: flow, week: flow, side: 'buyers', days: [{ day: Date.now() - 86_400_000, ...flow }], liquidity: { now: 52_000 }, ...over });

  test('the on-chain tab: the flow, and no block or age line under it', async () => {
    const { page, errors, done } = await dock('On-chain', () => ({ view: view({ block: BLOCK }), read: {} }));
    await page.locator('.ow-now .ow-side').waitFor({ timeout: 30_000 });
    assert.equal(await page.locator('.ow .rs').count(), 0);
    assert.doesNotMatch(await page.locator('.ow').innerText(), /Block|min ago/);
    assert.deepEqual(errors, []);
    await done();
  });
});
