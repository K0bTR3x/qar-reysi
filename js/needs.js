// Grandmother's list: medicine, groceries and firewood. She writes a thing down two days before it runs out, we buy it, carry it in, and it is crossed out.
// Nothing bad happens to her when we are late: after a day a neighbour brings it. Kept in the saved game as G.ev { due: { kind: day }, told, have: { kind: 'bag' | 'boot' | 'hand' }, put: { kind: day }, n, debt }.
import * as J from './trip.js';

// list: what stands on the paper; every: days until it is needed again; size: room in the bag or in the boot
export const GOODS = {
  erzaq: { name: 'Ərzaq qutusu', list: 'Un, yağ, çay', shop: 'bazar', price: 18, every: 5, size: 2, first: 3, go: 'Ərzağı', d: 'Un, yağ, çay, bir az da qənd. Evə, mətbəxə aparılır.' },
  odun: { name: 'Odun bağlaması', list: 'Odun', shop: 'tikinti', price: 14, every: 5, size: 3, first: 4, go: 'Odunu', d: 'Quru palıd, kəndirlə bağlanıb. Evə, sobanın yanına aparılır.' },
  derman: { name: 'Nənənin dərmanı', list: 'Təzyiq dərmanı', shop: 'aptek', price: 15, every: 7, size: 1, first: 5, bag: true, d: 'Təzyiq üçündür, həftəlik qutu. Nənənin əlinə verilir.' },
};
export const KINDS = Object.keys(GOODS), AHEAD = 2;
const ev = () => J.G.ev, turn = L => L[(J.G.ev?.n || 0) % L.length];
// the list begins once we have met her at home
export function start() { const G = J.G; if (G.ev || !G.told?.nene?.tanis) return; G.ev = { due: {}, told: {}, have: {}, put: {}, n: 0, debt: 0 }; for (const k of KINDS) G.ev.due[k] = G.day + GOODS[k].first; }
export const left = k => ev().due[k] - J.G.day;
export const list = () => ev() ? KINDS.filter(k => left(k) <= AHEAD) : [];
export const where = k => ev()?.have[k] || '', inHand = () => KINDS.find(k => where(k) === 'hand') || '', inBoot = () => KINDS.filter(k => where(k) === 'boot');
export const when = k => { const d = left(k); return d < 0 ? 'gecikir' : d === 0 ? 'bu gün' : d === 1 ? 'sabaha qədər' : `${d} günə`; };
// what the shop of this place has for us
export const sold = id => list().filter(k => GOODS[k].shop === id);
export const credit = k => k === 'derman' && J.G.money < GOODS[k].price && !ev().debt; // Nigar waits for the money
export function buy(k, free = false) { const g = GOODS[k]; if (!list().includes(k) || where(k)) return false; if (free) {} else if (J.G.money >= g.price) J.G.money -= g.price; else if (credit(k)) ev().debt = g.price; else return false; ev().have[k] = g.bag ? 'bag' : 'boot'; J.passTime(0.1); return true; }
export function repay() { const e = ev(); if (!e?.debt || J.G.money < e.debt) return false; J.G.money -= e.debt; e.debt = 0; return true; }
export const move = (k, w) => { if (where(k)) ev().have[k] = w; }, unhand = () => { const k = inHand(); if (k) move(k, 'boot'); };
function renew(k) { const e = ev(); delete e.have[k]; delete e.told[k]; e.due[k] = J.G.day + GOODS[k].every; e.put[k] = J.G.day; }
export function give(k) { if (!where(k)) return false; renew(k); ev().n++; return true; }
// everything she asked for is at home: she has time to think of our flask
export const calm = () => !!ev()?.n && !list().length;
// the wood runs out: the fire in the oven is low
export const low = () => !!ev() && left('odun') < 0;
// the wood we brought lies by the oven until she writes it down again, the box stands in the kitchen for the day
export const seen = k => { const p = ev()?.put[k]; return p !== undefined && ev().n > 0 && (k === 'odun' ? left(k) > AHEAD : p === J.G.day); };

const ASK = {
  erzaq: ['Un qabının dibi görünür. Yolun bazara düşsə, un, yağ, bir də çay al.', 'Çay qurtarır, bala. Çaysız ev olmaz. Un da yaz.', 'Bazara gedəsi olsan, yağ bitib. Un da götür, xəmir yoğuracağam.'],
  odun: ['Odun azalıb. Rövşəndə qurusu olur, yaşını götürmə.', 'Sobaya iki günlük odun qalıb. Yolun düşsə, bir bağlama gətir.', 'Gecələr şaxta artıb, odun tez gedir. Bir bağlama lazımdır.'],
  derman: ['Dərman qutusunda iki dənə qalıb. Nigar bilir, hansını.', 'Təzyiq dərmanım qurtarır. Tələsmə, yolun düşəndə al.', 'Aptekin yanından keçsən, dərmanımı götür. Adını yazmıram, Nigar bilir.'],
};
const NEIGHBOUR = { erzaq: 'Ərzağı qonşu gətirdi. Narahat olma, sən yoluna bax.', odun: 'Odunu qonşunun oğlu doğradı, gətirdi. Ev isinir. Sən yavaş sür.', derman: 'Dərmanı Nigar özü gətirdi, bir çay da içdi. Fikir eləmə.' };
const THANKS = {
  erzaq: ['Ağır idi? Ver bura... Yox, sən qoy, mən açım. Yağı da unutmamısan.', 'Çayın iyi gəldi. Otur, birinci stəkan səninkidir.', 'Unu yaxşı seçmisən. Baban həmişə nəmini gətirirdi.'],
  odun: ['Ora qoy, divara tərəf. Əlinə tikan batmadı ki?', 'Quru odundur, səsindən bilinir. Bu gecə isti yatacaqsan.', 'Sağ ol, bala. Bir az dincəl, soba özü danışsın.'],
};
export const thanks = k => turn(THANKS[k]);
// words for what she writes to us now, or ''; home: we are in the house and read the paper ourselves
export function tick(home) {
  start(); const e = ev(); if (!e) return '';
  for (const k of KINDS) if (left(k) < -1 && !where(k)) { renew(k); e.n ||= 0; if (!home) return NEIGHBOUR[k]; }
  const k = list().find(k => !e.told[k] && !where(k)); if (!k || !home && (J.G.hour < 7 || J.G.hour > 21)) return ''; e.told[k] = 1; return home ? '' : turn(ASK[k]);
}
// her answer when we ask what the house needs
export function answer() { const L = list().filter(k => !where(k)), low = s => s[0].toLocaleLowerCase('az') + s.slice(1); return L.length ? `Yazmışam, soyuducunun üstündədir: ${L.map(k => low(GOODS[k].list)).join(', ')}.` : ''; }

// The sheet of paper on the refrigerator, in her hand. Draws only when something changed.
export function paper(c, tex) {
  let was = ''; return () => {
    const L = [...list().map(k => [GOODS[k].list, where(k) ? 'alınıb' : when(k), 0]), ...KINDS.filter(k => ev()?.put[k] === J.G.day && ev().n && left(k) > AHEAD).map(k => [GOODS[k].list, '', 1])], key = JSON.stringify(L); if (key === was) return; was = key;
    const g = c.getContext('2d'), w = c.width, h = c.height, F = '"Segoe Print","Comic Sans MS",cursive'; g.fillStyle = '#f7f0da'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9d3dc'; for (let y = 78; y < h; y += 40) g.fillRect(0, y, w, 2); g.fillStyle = '#d99a8a'; g.fillRect(26, 0, 2, h);
    g.fillStyle = '#31456f'; g.textBaseline = 'alphabetic'; g.font = `700 30px ${F}`; g.fillText('Evə', 40, 66); let y = 112; if (!L.length) { g.font = `26px ${F}`; g.fillText('Hər şey var.', 40, y); g.fillText('Özün gəl.', 40, y + 40); }
    for (const [t, d, x] of L) { g.fillStyle = x ? '#8792a8' : '#31456f'; g.font = `27px ${F}`; g.fillText(t, 40, y); if (x) g.fillRect(36, y - 10, g.measureText(t).width + 8, 3); if (d) { g.fillStyle = '#a8432e'; g.font = `21px ${F}`; g.fillText(d, 60, y + 38); } y += d ? 80 : 40; } tex.needsUpdate = true;
  };
}
