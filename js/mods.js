// The look of the car: what Kamal can fit, what it costs, and the page where it is chosen. The shapes are in niva.js.
export const STOCK = { color: 'ag', roof: 'yox', rust: 2, rim: 'polad', tyre: 0, front: 0, side: 0, rack: 0, spare: 0, gear: 0, light: 0 };
export const COLORS = { ag: 0xd8d5ca, bej: 0xb79f78, xardal: 0xc7962c, narinci: 0xc4561d, albali: 0x7c1f22, zeytun: 0x56613a, yasil: 0x2f4a3a, firuze: 0x4b9490, goy: 0x2d5b86, qrafit: 0x33373b, gumus: 0xa9adb0, deniz: 0x1f3350, qum: 0x9a8a68, cemen: 0x8fa03a };
export const ROOFS = { yox: null, ag: 0xe6e3d8, qara: 0x1b1c1f }, RIMS = { polad: 0xb9b8b2, ag: 0xe9e6dc, qara: 0x35383d, burunc: 0x8d6430 };
export const RUST = [0, 0.5, 1]; // rust: 2 as found, 1 cleaned, 0 gone
const c = (v, t, p, sw) => ({ v, t, p, sw }), o = (v, t, p, d) => ({ v, t, p, d });
// view: how far the car is turned, how near the camera stands, how high it looks
export const CATS = [
  { k: 'kit', t: 'Hazır dəstlər', view: [0.75, 5.1, 1.0] },
  { k: 'color', t: 'Rəng', view: [0.75, 5.1, 1.0], items: [c('ag', 'Qar ağı', 0, COLORS.ag), c('bej', 'Bej', 45, COLORS.bej), c('xardal', 'Xardal', 45, COLORS.xardal), c('narinci', 'Narıncı', 45, COLORS.narinci), c('albali', 'Albalı', 45, COLORS.albali), c('zeytun', 'Zeytun', 45, COLORS.zeytun), c('firuze', 'Firuzəyi', 45, COLORS.firuze), c('goy', 'Göy', 45, COLORS.goy), c('qrafit', 'Qrafit', 45, COLORS.qrafit), c('yasil', 'Yaşıl', 45, COLORS.yasil), c('gumus', 'Gümüşü', 45, COLORS.gumus), c('deniz', 'Tünd göy', 45, COLORS.deniz), c('qum', 'Qum rəngi', 45, COLORS.qum), c('cemen', 'Çəmən yaşılı', 45, COLORS.cemen)] },
  { k: 'roof', t: 'Dam', view: [0.75, 5.1, 1.3], items: [o('yox', 'Kuzov rəngində', 0), c('ag', 'Ağ dam', 25, ROOFS.ag), c('qara', 'Qara dam', 25, ROOFS.qara)] },
  { k: 'rust', t: 'Pas', view: [1.35, 4.5, 0.8], items: [o(2, 'Olduğu kimi', 0), o(1, 'Pası təmizlə', 60, 'Yalnız dərin izlər qalır'), o(0, 'Tam bərpa et', 130, 'Kuzov tərtəmiz olur, pas geri qayıtmır')] },
  { k: 'tyre', t: 'Təkərlər', view: [1.15, 4.2, 0.6], items: [o(0, 'Zavod təkəri', 0), o(1, 'Böyük təkər', 120, 'Dərin qarda yaxşı gedir, yanacağı bir az çox yeyir'), o(2, 'Nəhəng təkər', 220, 'Dərin qarda ən yaxşısı, amma ağır qalxır'), o(3, 'Enli təkər', 200, 'Yolda möhkəm tutur, dərin qarda batır')] },
  { k: 'rim', t: 'Disklər', view: [1.35, 3.8, 0.5], items: [c('polad', 'Polad', 0, RIMS.polad), c('ag', 'Ağ', 35, RIMS.ag), c('qara', 'Qara', 35, RIMS.qara), c('burunc', 'Bürünc', 35, RIMS.burunc)] },
  { k: 'rack', t: 'Port baqaj', view: [0.95, 5.0, 1.6], items: [o(0, 'Boş dam', 0), o(1, 'Reylinq', 40), o(2, 'Səbət və iki kanistr', 110, 'Ehtiyat yanacaq: 10 litr. G menyusundan bakına tökülür'), o(3, 'Dam çadırı və tent', 260, 'Axşam 18:00-dan sonra içində yatmaq olur')] },
  { k: 'spare', t: 'Ehtiyat təkər', view: [3.75, 4.6, 1.0], items: [o(0, 'Qapaq boşdur', 0), o(1, 'Açıq təkər', 60, 'Təkər partlayanda yolda dəyişirsiniz'), { ...o(2, 'Çexollu təkər', 75, 'Çexolu çıxarsanız, açıq təkər də sizindir'), gives: 1 }] },
  { k: 'gear', t: 'Nərdivan və bidon', view: [-1.25, 4.6, 1.1], items: [o(0, 'Yanlar boşdur', 0), o(1, 'Yan nərdivan', 45, 'Sol yanda, dama qalxmaq üçün'), { ...o(2, 'Benzin bidonu', 50, 'Sağ yanda. 10 litr ehtiyat, G menyusundan bakına tökülür'), view: [1.55, 4.6, 1.1] }, { v: 3, t: 'Hər ikisi', of: [1, 2] }] },
  { k: 'light', t: 'Əlavə işıqlar', view: [0.3, 4.8, 1.2], items: [o(0, 'Yalnız faralar', 0), o(1, 'Duman işığı', 50, 'Çovğunda yolun yaxınını göstərir'), o(2, 'Dam işıqları', 90, 'Gecə uzağı göstərir'), { v: 3, t: 'Hər ikisi', of: [1, 2] }] },
  { k: 'front', t: 'Ön hissə', view: [0.4, 4.6, 0.8], items: [o(0, 'Zavod bamperi', 0), o(1, 'Güc bamperi və bucurqad', 130, 'Dərin qara batanda maşını yola çəkir'), o(2, 'Alçaq bamper', 110)] },
  { k: 'side', t: 'Yanlar', view: [1.2, 4.7, 0.8], items: [o(0, 'Olduğu kimi', 0), o(1, 'Offroad qoruyucular və şnorkel', 140), o(2, 'Enli qanadlar', 280)] },
];
export const KITS = [
  { v: 'offroad', t: 'Offroad', d: 'Nəhəng təkər, güc bamperi, şnorkel, səbət, ehtiyat təkər, nərdivan, bidon, bütün işıqlar', set: { tyre: 2, front: 1, side: 1, rack: 2, spare: 1, gear: 3, light: 3 } },
  { v: 'camper', t: 'Camper', d: 'Dam çadırı, tent, nərdivan, böyük və ehtiyat təkər, duman işığı, bej kuzov, ağ dam', set: { rack: 3, spare: 2, gear: 1, tyre: 1, light: 1, color: 'bej', roof: 'ag', rim: 'ag', front: 0, side: 0 } },
  { v: 'wide', t: 'Widebody', d: 'Enli qanadlar və təkərlər, alçaq bamper, qara disklər', set: { side: 2, tyre: 3, front: 2, rim: 'qara', rack: 0, spare: 0, gear: 0 } },
  { v: 'zavod', t: 'Zavod', d: 'Babanın aldığı günkü kimi: passız, ağ, reylinqli', set: { rust: 0, color: 'ag', roof: 'yox', rim: 'polad', tyre: 0, front: 0, side: 0, rack: 1, spare: 0, gear: 0, light: 0 } },
];
const cat = k => CATS.find(q => q.k === k), item = (k, v) => cat(k).items.find(q => q.v === v);
export const owned = (M, k, v) => { const q = item(k, v); return k === 'rust' ? v >= M.rust : q.of ? q.of.every(e => owned(M, k, e)) : !q.p || M[k] === v || !!M.own?.[k + v]; };
export const price = (M, k, v) => { const q = item(k, v); return owned(M, k, v) ? 0 : q.of ? q.of.reduce((a, e) => a + price(M, k, e), 0) : q.p; };
// a set costs less than its parts; what is already yours is not paid again
export const kitPrice = (M, kit) => Math.round(Object.entries(kit.set).reduce((a, [k, v]) => a + price(M, k, v), 0) * 0.85);
export function fit(M, set) { const own = { ...M.own }; for (const [k, v] of Object.entries({ ...M, ...set })) if (k !== 'own' && k !== 'rust') { const q = item(k, v); for (const e of q.of || [v]) own[k + e] = 1; if (q.gives) own[k + q.gives] = 1; } return { ...M, ...set, own }; }

// h: { G(), look(M), buy(set, cost), view(v), end() }
export function makeModMenu(box, h) {
  box.innerHTML = '<header><b></b><i></i></header><div role="listbox"></div><p></p><footer><button class="bk"></button><small>A/D: çevir</small></footer>';
  const [head, cash] = box.querySelector('header').children, list = box.querySelector('div'), note = box.querySelector('p'), back = box.querySelector('.bk'); let at = null, L = [], sel = 0, on = false, was = 0;
  const M = () => h.G().mods, mine = () => CARS[h.G().auto].ready ? CATS.filter(q => q.k === 'color' || q.k === 'rim') : CARS[h.G().auto].deck ? CATS.filter(q => q.k !== 'spare' && q.k !== 'gear') : CATS, same = s => Object.entries(s).every(([k, v]) => M()[k] === v);
  function rows() {
    if (!at) return mine().map(q => ({ t: q.t, go: () => open(q) }));
    const mk = (t, set, p, d, sw) => { const fitted = same(set); return { t, d, sw, set, p, fitted, view: null, poor: p > h.G().money, tag: fitted ? 'taxılıb' : p ? p + ' ₼' : at.k === 'rust' ? '' : 'sizindir' }; };
    if (at.k === 'kit') return KITS.map(q => { if (q.v === 'zavod' && h.G().auto !== 'niva') q = { ...q, d: 'Bazardan çıxdığı günkü kimi', set: { ...CARS[h.G().auto].mods } }; const set = q.v === 'zavod' ? q.set : { ...q.set }; return mk(q.t, set, kitPrice(M(), q), q.d); });
    return at.items.filter(q => at.k !== 'rust' || q.v <= M().rust).map(q => mk(q.t, { [at.k]: q.v }, price(M(), at.k, q.v), q.d, q.sw)).map((r, i) => Object.assign(r, { view: at.items.filter(q => at.k !== 'rust' || q.v <= M().rust)[i].view }));
  }
  function draw(i) {
    L = rows(); head.textContent = at ? at.t : 'Nivanın görünüşü'; cash.textContent = h.G().money + ' ₼'; back.textContent = at ? 'Geri' : 'Hazırdır, çıxaq';
    list.replaceChildren(...L.map((q, n) => { const b = document.createElement('button'), s = document.createElement('span'), e = document.createElement('em'); if (q.sw !== undefined) { const u = document.createElement('u'); u.style.background = '#' + q.sw.toString(16).padStart(6, '0'); b.append(u); } s.textContent = q.t; e.textContent = q.tag || ''; if (q.poor && !q.fitted) e.className = 'no'; b.append(s, e); b.setAttribute('role', 'option'); b.onclick = v => { v.stopPropagation(); if (at && sel !== n && matchMedia('(hover:none)').matches) return mark(n); mark(n); go(); }; b.onpointerenter = v => { if (v.pointerType === 'mouse' && sel !== n) mark(n); }; return b; }));
    mark(Math.max(0, Math.min(L.length - 1, i)));
  }
  function mark(i) {
    sel = i; [...list.children].forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-selected', n === i); }); list.children[i]?.scrollIntoView({ block: 'nearest' }); const q = L[i];
    note.textContent = !at ? '' : [q.d, q.fitted ? '' : q.poor ? `Pul çatmır: ${q.p - h.G().money} ₼ əskikdir.` : ''].filter(Boolean).join('. ').replace('..', '.'); h.look(at ? { ...M(), ...q.set } : M()); if (at?.items?.some(e => e.view)) h.view(q.view || at.view);
  }
  function open(q) { was = mine().indexOf(q); at = q; h.view(q.view); draw(Math.max(0, rows().findIndex(r => r.fitted))); }
  function go() { const q = L[sel]; if (!at) return q.go(); if (q.fitted || q.poor) return h.no?.(); h.buy(q.set, q.p); draw(sel); }
  function out() { if (at) { at = null; h.view(CATS[0].view); draw(was); } else api.close(); }
  back.onclick = e => { e.stopPropagation(); out(); };
  const api = {
    get on() { return on; }, get rows() { return L; }, open() { on = true; at = null; box.hidden = false; h.view(CATS[0].view); draw(0); }, close() { if (!on) return; on = false; box.hidden = true; h.look(M()); h.end(); }, mark, go, out,
    key(e) { const k = e.code; if (k === 'ArrowDown' || k === 'KeyS') mark((sel + 1) % L.length); else if (k === 'ArrowUp' || k === 'KeyW') mark((sel + L.length - 1) % L.length); else if (e.repeat) return; else if (k === 'Escape' || k === 'Backspace') out(); else if (k === 'Enter' || k === 'Space' || k === 'KeyF') go(); },
  };
  return api;
}

// ---------- the cars themselves (built in cars.js, sold by Əjdər)
// power: pull, top: metres a second, eat: fuel, heat: degrees of the heater, snow: how much better it floats, hold: room in the boot, tow: how little a load slows it, keep: how well it holds the warmth
export const CARS = {
  niva: { name: 'Niva', d: 'Babanın maşını', price: 0, tank: 40, power: 1, top: 28, eat: 1, heat: 0, snow: 0, hold: 0, tow: 1, mods: STOCK },
  vaqon: { name: 'Universal', kind: 'uni', d: 'Yolda sürətli, içi isti', price: 400, tank: 55, power: 1.14, top: 32, eat: 0.78, heat: 5, snow: -0.4, hold: 2, tow: 0.9, mods: { ...STOCK, color: 'yasil', rust: 0, rim: 'ag' } },
  pikap: { name: 'Pikap', kind: 'minik', d: 'Ağır yükün maşını', price: 650, tank: 60, power: 1.1, top: 27, eat: 1.15, heat: -2, snow: 0.4, hold: 6, tow: 0.35, mods: { ...STOCK, color: 'goy', rust: 1, rim: 'ag' } },
  yeddi: { name: 'Yeddilik', deck: true, kind: 'minik', d: 'Sadə sedan, dərin qara girmir', price: 220, tank: 39, power: 0.92, top: 27, eat: 0.8, heat: 0, snow: -0.6, hold: 0, tow: 1.15, mods: { ...STOCK, color: 'bej', rust: 1, rim: 'ag' } },
  ceyirtke: { name: 'Çəyirtkə', kind: 'minik', d: 'Balaca hetçbek, yüngül və iti', price: 300, tank: 45, power: 1.14, top: 33, eat: 0.68, heat: 2, snow: -0.6, hold: 0, tow: 1.15, mods: { ...STOCK, color: 'cemen', rust: 0, rim: 'ag' } },
  dordgoz: { name: 'Dördgöz', kind: 'uni', d: 'Uzun universal, yumşaq və çox isti', price: 480, tank: 65, power: 1.2, top: 34, eat: 0.88, heat: 7, snow: -0.5, hold: 4, tow: 0.8, mods: { ...STOCK, color: 'gumus', rust: 0, rim: 'ag' } },
  colluk: { name: 'Çöllük', kind: 'uni', d: 'Hündür universal, qardan qorxmur', price: 560, tank: 60, power: 1.16, top: 32, eat: 0.95, heat: 5, snow: 0.3, hold: 3, tow: 0.8, mods: { ...STOCK, color: 'zeytun', rust: 0, rim: 'ag' } },
  pasa: { name: 'Paşa', kind: 'yol', d: 'Yüngül yolsuzluq maşını', price: 600, tank: 70, power: 1.15, top: 29, eat: 1.15, heat: 3, snow: 0.7, hold: 3, tow: 0.6, mods: { ...STOCK, color: 'deniz', rust: 0, rim: 'ag', spare: 1 } },
  patrul: { name: 'Patrul', kind: 'yol', d: 'Ağır, uzun, dayanmaz', price: 720, tank: 80, power: 1.24, top: 28, eat: 1.35, heat: 2, snow: 1.0, hold: 5, tow: 0.45, mods: { ...STOCK, color: 'ag', rust: 0, rim: 'ag', spare: 1 } },
  seksen: { name: 'Səksənlik', kind: 'yol', d: 'Uzaq yolun rahat maşını', price: 780, tank: 85, power: 1.24, top: 30, eat: 1.25, heat: 5, snow: 0.9, hold: 4, tow: 0.5, mods: { ...STOCK, color: 'qum', rust: 0, rim: 'ag' } },
  qirgi: { name: 'Qırğı', kind: 'minik', d: 'Ən sürətli hetçbek, qarda ehtiyatlı olun', price: 380, tank: 55, power: 1.25, top: 35, eat: 0.8, heat: 3, snow: -0.7, hold: 0, tow: 1.15, mods: { ...STOCK, color: 'albali', rust: 0, rim: 'ag' } },
  dovsan: { name: 'Dovşan', kind: 'yol', d: 'Balaca, yüngül, qarda batmır', price: 450, tank: 40, power: 0.95, top: 26, eat: 0.72, heat: 1, snow: 1.1, hold: 0, tow: 0.85, mods: { ...STOCK, color: 'xardal', rust: 0, rim: 'qara', roof: 'qara', spare: 1 } },
  coban: { name: 'Çoban', kind: 'yol', d: 'Sadə, möhkəm, yükü sevir, içi soyuq', price: 690, tank: 75, power: 1.15, top: 26, eat: 1.2, heat: -3, snow: 1.1, hold: 6, tow: 0.42, mods: { ...STOCK, color: 'firuze', rust: 0, rim: 'ag', roof: 'ag', spare: 1 } },
  general: { name: 'General', kind: 'yol', d: 'Güclü, isti, bahalı', price: 980, tank: 95, power: 1.38, top: 31, eat: 1.5, heat: 6, snow: 1.0, hold: 4, tow: 0.45, mods: { ...STOCK, color: 'qrafit', rust: 0, rim: 'qara', spare: 2 } },
  narinci: { name: 'Narıncı', kind: 'yol', d: 'Yolsuzluq ustası', price: 850, tank: 65, power: 1.3, top: 29, eat: 1.4, heat: 2, snow: 1.2, hold: 2, tow: 0.7, ready: true, mods: { ...STOCK, color: 'narinci', rust: 0, rim: 'qara', spare: 1, front: 1, light: 2 } },
};
export const IDS = Object.keys(CARS);
