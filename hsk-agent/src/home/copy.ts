// Every word on the home page, in both languages. The page says only what the app and the contract do today; figures
// come from the chain and the server, never from here (the new vault's starting limits are the factory's own: README).
import type { Lang } from '../lang.ts';
import type { SceneId } from './jar.ts';

export interface HomeCopy {
  title: string;
  nav: { probe: string; how: string; agents: string; faq: string; app: string; menu: string; lang: string; page: string };
  h1: [string, string]; sub: string; pick: string; tryIt: string; note: string;
  scenes: Record<SceneId, { chip: string; line: (cap: string) => string }>;
  scenesLabel: string; ok: string; no: string; wallet: string; dex: string;
  real: string; unit: (one: string) => string; drawing: string;
  day: string; onSwap: string; bought: string; sold: string; trades: string; stripLabel: string;
  probeH: string; probeP: string; probeGo: string; probeAgain: string; probeBusy: string; probeFail: string; probeOpen: string; probeIdle: string; probeTech: string; probeOk: string;
  howH: string; steps: { t: string; p: string }[];
  perTrade: string; perDay: string; stop: string; yourVault: string; made: string; pause: string; paused: string; lastReal: string; exampleTag: string; why: string; exampleWhy: string; notes: { on: string; off: string; share: (pct: string) => string };
  ringH: string; ringP: string; ringThen: (won: string) => string; ringHold: string; ringOpen: string; ringNote: string; ringFail: string; prev: string; next: string; ringWait: string;
  moreH: string;
  ai: { t: string; p: string; moa: string; hold: (c: string) => string; tag: string; none: string };
  say: { t: string; ask: string; answer: string; go: string };
  gap: { t: string; p: string; higher: (v: string) => string; lower: (v: string) => string; none: string };
  lp: { t: string; p: string }; share: { t: string; p: string };
  faqH: string; faq: [string, string][];
  endH: string; endP: string;
  foot: { state: string; trust: string; vaults: string; source: string; code: string; play: string; still: string };
}

const ko: HomeCopy = {
  title: 'Moa: 돈은 나만 꺼내는 AI 트레이딩 에이전트',
  nav: { probe: '금고 시험', how: '사용법', agents: '에이전트', faq: '질문', app: '앱 열기', menu: '메뉴', lang: 'English', page: '페이지 안에서 이동' },
  h1: ['AI에게 맡겨도', '돈은 나만 꺼내요'],
  sub: '에이전트는 내가 정한 한도 안에서만 사고팔아요. 그 한도는 HSK Chain에 있는 내 금고가 지켜요.',
  pick: '에이전트 고르기', tryIt: '금고 시험해 보기',
  note: '지갑 없이 둘러볼 수 있어요. 감사 전이라 적은 금액만 쓰세요.',
  scenes: {
    trade: { chip: '사고팔기', line: () => '한도 안의 거래는 지나가요.' },
    withdraw: { chip: '몰래 꺼내기', line: () => '에이전트는 돈을 꺼낼 수 없어요.' },
    over: { chip: '한도 넘기', line: (cap) => (cap ? `한 번에 ${cap}까지. 더 큰 주문은 막혀요.` : '정한 한도보다 큰 주문은 막혀요.') },
    owner: { chip: '내가 꺼내기', line: () => '뚜껑은 내 지갑으로만 열려요.' },
  },
  scenesLabel: '금고에 해 볼 일', ok: '통과', no: '막힘', wallet: '내 지갑', dex: 'HSKSwap',
  real: '지금 운영 중인 금고', unit: (one) => `동전 하나 = ${one}`, drawing: '금고 그림',
  day: '24시간', onSwap: 'HSKSwap', bought: '샀어요', sold: '팔았어요', trades: '이 금고의 실제 거래', stripLabel: '지금 가격과 최근 거래',
  probeH: '정말 못 꺼내는지 해 보세요', probeP: '에이전트인 척하고 진짜 금고를 여섯 번 건드려요. 시험일 뿐, 거래는 보내지 않아요.',
  probeGo: '시험하기', probeAgain: '다시 시험하기', probeBusy: '금고에 묻는 중', probeFail: '체인에서 답을 못 받았어요. 잠시 뒤 다시 해 주세요.',
  probeOpen: '금고 들여다보기', probeIdle: '시험하기를 누르면 금고가 직접 답해요.', probeTech: '컨트랙트의 답', probeOk: '오류 없음',
  howH: '세 단계면 돼요',
  steps: [
    { t: '지갑으로 로그인', p: '내 금고가 하나 생겨요. 만드는 가스비는 Moa가 내요.' },
    { t: '한도를 정하고 맡기기', p: '한 번에 얼마, 하루에 얼마까지 쓸지 내가 정해요.' },
    { t: '지켜보다가 멈추기', p: '왜 사고팔았는지 알려 줘요. 언제든 멈추고 꺼낼 수 있어요.' },
  ],
  perTrade: '한 번에', perDay: '하루에', stop: '손절', yourVault: '내 금고', made: '만들었어요', pause: '멈추기', paused: '멈췄어요',
  lastReal: '실제 거래', exampleTag: '예시', why: '이유', exampleWhy: '많이 떨어져서 샀어요',
  notes: { on: '살 신호가 켜졌어요', off: '신호가 꺼져서 팔았어요', share: (p) => `코인 비중을 ${p}%로 맞췄어요` },
  ringH: '누구에게 맡길까요?', ringP: '손해 본 결과도 그대로 보여 드려요.',
  ringThen: (w) => `1년 전 ${w}을 맡겼다면`, ringHold: '그냥 들고 있었다면', ringOpen: '자세히 보기',
  ringNote: '지난 1년 가격에 규칙을 돌려 본 결과예요. 거래 비용은 뺐어요. 앞으로의 수익을 약속하지 않아요.',
  ringFail: '지금은 성적을 불러오지 못했어요.', ringWait: '성적을 불러오고 있어요.', prev: '이전 에이전트', next: '다음 에이전트',
  moreH: '이런 것도 할 수 있어요',
  ai: { t: 'Moa AI', p: '네 시간마다 시장을 보고 코인을 얼마나 들고 있을지 정해요.', moa: 'Moa AI', hold: (c) => `${c} 그냥 보유`, tag: '모의 기록', none: '아직 보여 드릴 기록이 없어요.' },
  say: { t: '말로 만드는 에이전트', ask: '매일 비트코인 5달러씩 사 줘', answer: '좋아요. 하루 한 번, $5씩 살게요.', go: '직접 만들기' },
  gap: { t: '거래소와 가격 비교', p: 'HSKSwap 가격이 거래소 Gate보다', higher: (v) => `${v} 비싸요`, lower: (v) => `${v} 싸요`, none: '지금은 가격을 못 읽었어요.' },
  lp: { t: '유동성 공급', p: '여섯 가지 방법 중에 골라요.' },
  share: { t: '내 에이전트 공유', p: '남이 쓰면 거래마다 최대 1%를 받아요.' },
  faqH: '자주 묻는 질문',
  faq: [
    ['돈을 잃을 수도 있나요?', '네. 에이전트가 산 코인이 떨어지면 잃어요. 금고는 돈을 빼 가는 것과 한도를 넘는 거래를 막아 주지만, 손실까지 막지는 못해요.'],
    ['Moa가 내 돈을 꺼낼 수 있나요?', '아니요. 출금은 금고 주인만, 주인의 지갑으로만 할 수 있어요. 컨트랙트 코드가 공개돼 있고, 위에서 직접 시험할 수 있어요.'],
    ['수수료는 얼마인가요?', '지금 Moa가 받는 수수료는 없어요. HSKSwap 수수료 0.3%는 거래마다 들어요. 남이 만든 에이전트는 만든 사람이 최대 1%를 받을 수 있어요.'],
    ['지갑이 없어도 되나요?', '네. 데모로 전부 둘러볼 수 있고, 데모에서는 아무것도 보내지 않아요.'],
    ['언제든 멈출 수 있나요?', '네. 멈추기를 누르면 새 거래를 하지 않아요. 돈은 내 지갑으로 바로 꺼낼 수 있고, 그 가스비는 내가 내요.'],
    ['보안 감사를 받았나요?', '아직이에요. 테스트와 자동 점검은 거쳤지만 외부 감사는 없었어요. 잃어도 괜찮은 만큼만 넣으세요.'],
  ],
  endH: '작게 시작해 보세요', endP: '새 금고의 한도는 한 번에 $50, 하루에 $100이에요. 더 낮춰도 돼요.',
  foot: { state: 'HSK Chain 메인넷 · 감사 전', trust: '수익 구조와 위험', vaults: '모든 금고', source: '컨트랙트', code: 'GitHub', play: '움직임 켜기', still: '움직임 끄기' },
};

const en: HomeCopy = {
  title: 'Moa: an AI trading agent that cannot take your money',
  nav: { probe: 'Test the vault', how: 'How it works', agents: 'Agents', faq: 'Questions', app: 'Open app', menu: 'Menu', lang: '한국어', page: 'On this page' },
  h1: ['Let AI trade.', 'Only you withdraw.'],
  sub: 'Agents buy and sell only inside the limits you set. Your own vault on HSK Chain enforces them.',
  pick: 'Pick an agent', tryIt: 'Test the vault',
  note: 'Look around without a wallet. Not audited yet, so use small amounts.',
  scenes: {
    trade: { chip: 'Trade', line: () => 'A trade inside the limits goes through.' },
    withdraw: { chip: 'Sneak money out', line: () => 'The agent cannot take money out.' },
    over: { chip: 'Break the limit', line: (cap) => (cap ? `${cap} at a time. Anything bigger is refused.` : 'Anything over your limit is refused.') },
    owner: { chip: 'I withdraw', line: () => 'The lid opens only for your wallet.' },
  },
  scenesLabel: 'Things to try on the vault', ok: 'Passed', no: 'Refused', wallet: 'Your wallet', dex: 'HSKSwap',
  real: 'A vault running now', unit: (one) => `One coin = ${one}`, drawing: 'A drawing of a vault',
  day: '24h', onSwap: 'HSKSwap', bought: 'bought', sold: 'sold', trades: 'Real trades from this vault', stripLabel: 'Prices now and recent trades',
  probeH: 'Try to take the money', probeP: 'Poke a real vault six times as if you were the agent. It is a simulation: no trade is sent.',
  probeGo: 'Run the test', probeAgain: 'Test again', probeBusy: 'Asking the vault', probeFail: 'The chain did not answer. Try again in a moment.',
  probeOpen: 'Look inside the vault', probeIdle: 'Run the test and the vault answers for itself.', probeTech: 'The contract’s answer', probeOk: 'no error',
  howH: 'Three steps',
  steps: [
    { t: 'Log in with a wallet', p: 'You get a vault of your own. Moa pays the gas to make it.' },
    { t: 'Set limits and hire', p: 'You decide how much per trade and how much a day.' },
    { t: 'Watch, and stop any time', p: 'It tells you why it bought or sold. Pause it or withdraw whenever you like.' },
  ],
  perTrade: 'Per trade', perDay: 'A day', stop: 'Stop-loss', yourVault: 'Your vault', made: 'Created', pause: 'Pause', paused: 'Paused',
  lastReal: 'A real trade', exampleTag: 'Example', why: 'Why', exampleWhy: 'Bought after a big drop',
  notes: { on: 'the buy signal came on', off: 'the signal went off, so it sold', share: (p) => `set the share to ${p}%` },
  ringH: 'Who gets the job?', ringP: 'Losses are shown as they are.',
  ringThen: (w) => `${w} handed over a year ago`, ringHold: 'Just holding', ringOpen: 'See the details',
  ringNote: 'Each rule run over last year’s prices, after trading costs. It does not promise future returns.',
  ringFail: 'The results could not be loaded right now.', ringWait: 'Loading the results.', prev: 'Previous agent', next: 'Next agent',
  moreH: 'And there is more',
  ai: { t: 'Moa AI', p: 'Looks at the market every four hours and decides how much of a coin to hold.', moa: 'Moa AI', hold: (c) => `Holding ${c}`, tag: 'On paper', none: 'No record to show yet.' },
  say: { t: 'Make an agent by asking', ask: 'Buy $5 of bitcoin every day', answer: 'Sure. $5, once a day.', go: 'Make one' },
  gap: { t: 'Against the exchange', p: 'HSKSwap’s price next to Gate’s', higher: (v) => `${v} higher`, lower: (v) => `${v} lower`, none: 'Prices could not be read right now.' },
  lp: { t: 'Supply liquidity', p: 'Pick one of six ways.' },
  share: { t: 'Share your agent', p: 'Earn up to 1% a trade when others use it.' },
  faqH: 'Questions',
  faq: [
    ['Can I lose money?', 'Yes. If a coin the agent bought falls, you lose. The vault stops money being taken and trades over your limits. It does not stop losses.'],
    ['Can Moa take my money?', 'No. Only the vault’s owner can withdraw, and only to the owner’s wallet. The contract’s code is public, and you can test it above.'],
    ['What does it cost?', 'Moa charges nothing today. HSKSwap’s 0.3% fee applies to every trade. The maker of a shared agent may ask up to 1%.'],
    ['Do I need a wallet?', 'Not to look around. The whole app works as a demo that sends nothing.'],
    ['Can I stop at any time?', 'Yes. Pause, and it makes no new trades. You can withdraw to your wallet right away, and you pay the gas for that.'],
    ['Is it audited?', 'Not yet. It has tests and automated checks, but no outside audit. Put in only what you can afford to lose.'],
  ],
  endH: 'Start small', endP: 'A new vault starts at $50 a trade and $100 a day. You can set it lower.',
  foot: { state: 'HSK Chain mainnet · not audited', trust: 'Fees and risks', vaults: 'Every vault', source: 'Contract', code: 'GitHub', play: 'Turn motion on', still: 'Turn motion off' },
};

export const COPY: Record<Lang, HomeCopy> = { ko, en };
