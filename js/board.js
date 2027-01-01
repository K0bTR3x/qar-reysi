// The wooden boards: bag, map and settings share one frame. Also the title screen's cards.
import { BLOOMS } from './words.js';
import { GOODS, KINDS, where } from './needs.js';
import * as J from './trip.js';
import { facets, uiIcon, cargoIcon, wallpaper } from './art.js';

const $ = id => document.getElementById(id), rnd = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
export const BOARDS = ['bag', 'map', 'set'];
// ---------- Wood, paper, snow ----------
export function dress() {
  const css = document.documentElement.style, r = rnd(41);
  for (const [k, v] of Object.entries({ wood: facets(1200, 800, 74, ['#8d5f3b', '#7d5233', '#6d462b'], 6), plank: facets(600, 70, 44, ['#9c6b44', '#865a38'], 8), paper: facets(1100, 760, 120, ['#f8efdc', '#f4e9d1', '#eee0c3'], 12, 0.035) })) css.setProperty('--f-' + k, v);
  // the edge of the paper is a little torn
  const p = [], j = (a, b) => (a + r() * (b - a)).toFixed(1), n = 22; for (let i = 0; i <= n; i++) p.push(`${i / n * 100}% ${j(0, 5)}px`); for (let i = 1; i < 14; i++) p.push(`calc(100% - ${j(0, 5)}px) ${i / 14 * 100}%`); for (let i = n; i >= 0; i--) p.push(`${i / n * 100}% calc(100% - ${j(0, 5)}px)`); for (let i = 13; i > 0; i--) p.push(`${j(0, 5)}px ${i / 14 * 100}%`); css.setProperty('--torn', `polygon(${p.join(',')})`);
  const snow = (w, s) => { const q = rnd(s), T = [], B = []; for (let x = 0; x <= w; x += 26) { T.push([x, 10 - Math.sin(x / w * 3.14) * 4 - q() * 4]); B.push([x, 17 + q() * (x % 78 ? 7 : 17)]); } const L = a => a.map(v => v.map(m => m.toFixed(1)).join(' ')).join('L'); return `<svg viewBox="0 0 ${w} 36" preserveAspectRatio="none" aria-hidden="true"><path d="M${L(T)}L${L([...B].reverse())}Z" fill="#c5d8e8"/><path d="M${L(T)}L${L(B.map(([x, y]) => [x, y - 6]).reverse())}Z" fill="#fff"/></svg>`; };
  document.querySelectorAll('[data-snow]').forEach((e, i) => { e.innerHTML = snow(+e.dataset.snow, 17 + i * 5); });
  const iron = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M0 12L12 0H60L52 16H22L16 22V52L0 60Z" fill="#6f879b"/><path d="M0 12L12 0H60L56 8H16L8 16V56L0 60Z" fill="#93a9ba"/><path d="M12 9l5 1 1 5-4 3-5-3z" fill="#3e5264"/></svg>'; document.querySelectorAll('.iron').forEach(e => { e.innerHTML = iron; });
}
// ---------- Settings: a row of choices in place of the browser's own list ----------
export function dressSettings() {
  const root = $('p-set'), tabs = $('setTabs'), secs = [...root.querySelectorAll('section')];
  tabs.innerHTML = secs.map((s, i) => `<button data-i="${i}">${s.dataset.t}</button>`).join(''); const show = i => { secs.forEach((s, k) => { s.hidden = k !== i; }); [...tabs.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('setBody').scrollTop = 0; }; show(0);
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); };
  root.querySelectorAll('select').forEach(s => {
    const d = document.createElement('div'); d.className = 'step'; d.innerHTML = '<button aria-label="Əvvəlki">‹</button><b></b><button aria-label="Növbəti">›</button>'; s.hidden = true; s.after(d); const [a, t, b] = d.children, put = () => { t.textContent = s.selectedOptions[0]?.textContent || ''; };
    const go = k => { s.selectedIndex = (s.selectedIndex + k + s.options.length) % s.options.length; s.dispatchEvent(new Event('change')); put(); }; a.onclick = e => { e.preventDefault(); go(-1); }; b.onclick = e => { e.preventDefault(); go(1); }; s.put = put; put();
  });
  root.querySelectorAll('.ck').forEach(l => { if (l.querySelector('select')) l.onclick = e => { if (!e.target.closest('button')) e.preventDefault(); }; });
}
// ---------- Bag ----------
const goods = w => KINDS.filter(k => where(k) === w).map(k => ({ id: 'ev-' + k, n: GOODS[k].name, icon: k === 'odun' ? uiIcon('odun') : cargoIcon(k), size: GOODS[k].size, d: GOODS[k].d }));
const SIZE = { erzaq: 4, derman: 2, vaksin: 2, yem: 5, sovqat: 2, mektub: 1, suse: 4, sement: 5, sud: 4, baliq: 3, taxta: 5 }, BAG = 6, TRUNK = 10; // room each cargo takes in the boot
// near: we stand by the car or sit in it
function things({ near }) {
  const G = J.G, j = G.job, cup = G.cup || 0;
  return {
    bag: [{ id: 'cup', n: 'Yol stəkanı', icon: uiIcon(cup ? 'cup' : 'cup0'), q: cup, size: 1, d: cup ? `İsti qəhvə, ${cup} qurtum qalıb. Hər qurtum bir az isidir.` : 'Boşdur. «Ocaq»da 4 ₼-a doldururlar.', act: cup ? 'Bir qurtum iç' : '' }, ...(G.kete ? [{ id: 'kete', n: 'Nənənin kətəsi', icon: uiIcon('kete'), q: G.kete, size: 1, d: 'Dəsmala bükülüb, hələ yağ iyi verir. Özün də yeyə bilərsən, kimə lazımdırsa, verə də bilərsən.', act: 'Birini ye' }] : []), ...(G.gul ? [{ id: 'gul', n: BLOOMS[G.gul].n, icon: uiIcon(G.gul), size: 1, d: `Solmazın dükanından. ${G.gul === 'dibcek' ? 'Torpağı təzədir, yaşayır' : 'Kağıza bükülüb'}. Kimə vermək istəyirsənsə, söhbətdə verirsən.` }] : []), ...goods('bag')],
    trunk: !near ? [] : [...(j?.where === 'boot' ? [{ id: 'cargo', n: J.CARGO[j.kind].name, icon: cargoIcon(j.kind), size: SIZE[j.kind] || 3, d: `${J.stop(j.to).to} aparılır, ${Math.round(j.cond)}% salamatdır. ${J.CARGO[j.kind].note[0].toLocaleUpperCase('az')}${J.CARGO[j.kind].note.slice(1)}.` }] : []), ...goods('boot')],
    story: [...Object.keys(J.WEAR).filter(k => G.wear?.[k]).map(k => ({ id: k, n: J.WEAR[k].n, icon: uiIcon(k), d: `Kənandan alınıb, əynindədir. Soyuğun ${Math.round(J.WEAR[k].w * 100)} faizini kəsir.` })), { id: 'key', n: 'Maşının açarı', icon: uiIcon('key'), d: 'Babadan qalıb. Nənə onu sənə verdi.' }, { id: 'phone', n: 'Telefon', icon: uiIcon('phone'), d: 'Mesajlar, kontaktlar və kamera buradadır.', act: 'Telefonu aç' }, ...(G.told?.ferma?.elcek ? [{ id: 'glove', n: 'Babanın əlcəkləri', icon: uiIcon('glove'), d: 'Həsəngildə qalmışdı. Sağ tayının baş barmağını nənə yamayıb.' }] : [])],
  };
}
export function makeBag({ near, use }) {
  const box = $('p-bag'); let sel = 'cup';
  function draw(focus) {
    const n = near(), t = things({ near: n }), all = [...t.bag, ...t.trunk, ...t.story], s = all.find(i => i.id === sel) || all[0]; sel = s.id;
    const cell = i => `<button class="it" data-i="${i.id}" aria-pressed="${i.id === sel}" aria-label="${i.n}" style="grid-column:span ${i.size || 1}">${i.icon}${i.q ? `<b>${i.q}</b>` : ''}</button>`, grid = (L, max) => { const used = L.reduce((a, i) => a + i.size, 0); return L.map(cell).join('') + '<i></i>'.repeat(max - used); }, sum = L => L.reduce((a, i) => a + i.size, 0);
    box.innerHTML = `<div class="bagL"><h3>Çanta <small>${sum(t.bag)}/${BAG}</small></h3><div class="cells b">${grid(t.bag, BAG)}</div><h3>Baqaj ${n ? `<small>${sum(t.trunk)}/${TRUNK}</small>` : ''}</h3>${n ? `<div class="cells t">${grid(t.trunk, TRUNK)}</div>` : '<p class="far">Baqaj yalnız maşının yanında açılır.</p>'}<h3>Həmişə üstümdə</h3><div class="cells s">${t.story.map(cell).join('')}</div></div>
      <aside><div class="pic">${s.icon}</div><h2>${s.n}</h2><p>${s.d}</p>${s.act ? `<button class="go" data-use="${s.id}">${s.act}</button>` : ''}<div class="cash">${uiIcon('cash')}${Math.round(J.G.money)} ₼</div></aside>`;
    if (focus) box.querySelector(focus === 'use' ? '[data-use]' : `[data-i="${sel}"]`)?.focus({ preventScroll: true });
  }
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.use) { use(b.dataset.use); if (!box.hidden) draw(J.G.cup ? 'use' : true); } else { sel = b.dataset.i; draw(true); } });
  return { draw };
}
// ---------- Title ----------
export function slotCard(n, s, sure) {
  const G = s, place = G && J.stop(G.at)?.name, st = G && J.weatherOf(G);
  return `<div class="slot ${G ? '' : 'new'}"><button class="pick" data-n="${n}"><span class="th">${G ? wallpaper(G.hour, st !== 'clear' && st !== 'snow') : '<i></i>'}</span><span class="tx"><small>Oyun ${n}</small><b>${G ? place : 'Yeni oyun'}</b></span>${G ? `<span class="st"><b>Gün ${G.day}, ${J.clock(G.hour)}</b><span>${Math.round(G.money)} ₼, ${G.trips} çatdırılma</span></span>` : ''}</button>${G ? `<button class="del" data-del="${n}">${sure ? 'Dəqiq silinsin?' : 'Sil'}</button>` : ''}</div>`;
}
