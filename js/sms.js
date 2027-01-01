// Short messages: who writes to us, what we can answer with one tap, and when the answer comes.
// Nothing here knows about the screen: phone.js draws it, main.js shows the note. J is the trip (trip.js), bond counts the hearts (words.js).
// Kept in the saved game: G.msg { id: { L: [[mine, text, hour]], n: unread } }, G.mq: answers on their way, G.off: the offer on the table, G.sent: what was already written today.
const CAP = 24, low = s => s[0].toLocaleLowerCase('az') + s.slice(1);
// hours in which they look at the telephone
const AWAKE = { baytar: [7, 23.5], ferma: [6, 22.5], qaraj: [7.5, 22], nene: [6, 23], meteo: [0, 24], bazar: [7, 22], aptek: [7, 23], tikinti: [6.5, 21], poct: [7, 21.5] };
export const TEXTERS = Object.keys(AWAKE);
const TAKE = { vaksin: 'Vaksini aparıram', yem: 'Yemi aparıram', sovqat: 'Sovqatı aparıram', erzaq: 'Ərzağı aparıram', derman: 'Dərmanı aparıram', sement: 'Sementi aparıram', suse: 'Şüşəni aparıram', mektub: 'Məktubları aparıram' };
// those who send work, and how each of them writes about it: open: the hours of the door, list: the cargo, many: when there are two
const GIVER = {
  baytar: { open: [8, 21] },
  bazar: { open: [8, 20], one: ['Salam! Yeşik yığılıb, ayaqları yoxdur: {}. Aparan olarsan?', 'Bir yük var, adını sənə yazmışam: {}. Gələrsən?', 'Piştaxtada yer tutur: {}. Xilas et məni.'], yes: ['Ay sağ ol! Qapını açıb gözləyirəm.', 'Bilirdim! Yeşiyə sənin adını yazdım.'], late: 'Ay sağ ol! Səhər səkkizdən gəl, çörək də təzə olar.', none: 'Bu gün hamı toxdur, yük yoxdur. Sabah yenə soruş.', no: ['Olsun. Kartof gözləməyi bacarır.', 'Eybi yox, özünü yorma.'], back: ['Eybi yox, başqasını taparam.', 'Yeşik fəda olsun. Özün necəsən?'] },
  aptek: { open: [8, 22], one: ['Salam. {} lazımdır. Vaxtınız olsa, apara bilərsiniz?', 'Narahat edirəm, üzr istəyirəm: {}. Gözləyən var.', 'Sizə bir xahişim var. Yük: {}. Donmamalıdır.'], yes: ['Çox sağ olun. Hazırlayıram, üç dəfə yoxlayacağam.', 'Təşəkkür edirəm. Piştaxtada olacaq.'], late: 'Təşəkkür edirəm. Səhər səkkizdən sonra buyurun, qutu hazır olacaq.', none: 'Bu gün göndəriləcək dərman yoxdur. Bu, yaxşı xəbərdir.', no: ['Başa düşürəm. Sağ olun ki, dediniz.', 'Narahat olmayın, başqa yol taparam.'], back: ['Başa düşürəm. Başqasını taparam.', 'Dərmanı yenidən yığaram. Siz salamatsınız?'] },
  poct: { open: [8, 19], one: ['Salam! Möhürlənib, bağlanıb: {}. Yolun düşür?', 'Gözləyən var, mən isə piştaxtadan çıxa bilmirəm. {}. Apararsan?', 'Poçt gəldi. {}. Yüngüldür, baqajda yer tutmur.'], yes: ['Əla! Adını jurnala yazdım, möhürü də vurdum.', 'Sağ ol! İpini ikiqat bağlayıram.'], late: 'Əla! Poçt səhər səkkizdə açılır. Bir dəqiqə tez gəlsən, qapıda gözləyərsən.', none: 'Bu gün çanta boşdur. Mən onu hər halda silkələdim.', no: ['Olsun, sabahkı poçtla gedər.', 'Yaxşı. Məktub gözləməyi bacarır, adam bacarmır, amma olsun.'], back: ['Yaxşı, başqası ilə göndərərəm.', 'Poçtu yoldan götürtdürərəm. İslanmayıb ki?'] },
  tikinti: { open: [8, 19], one: ['{}. Apararsan?', 'Yük var. {}.', 'Hazırdır: {}. Gəl.'], yes: ['Yaxşı. Gözləyirəm.', 'Hə. Gəl.'], late: 'Səhər səkkizdə.', none: 'Yoxdur.', no: ['Yaxşı.', 'Olsun.'], back: ['Yaxşı.', 'Olur. Yükü özüm götürərəm.'] },
};

export function makeSms(J, { bond, near = () => '', onNew = () => {}, take = () => {}, changed = () => {}, need = () => '' }) {
  const G = () => J.G, now = () => G().day * 24 + G().hour, T = id => G().told?.[id] || {}, box = id => ((G().msg ||= {})[id] ||= { L: [], n: 0 });
  const lv = id => T(id).tanis || id !== 'baytar' ? bond(id) : 0, turn = L => L[(G().day * 3 + G().trips) % L.length], love = id => [T(id).hiss, T(id).gozle].includes('sevgi');
  const can = id => id === 'nene' || id in AWAKE && (Object.keys(T(id)).length > 0 || !!G().msg?.[id]);
  const add = (id, mine, text) => { const b = box(id); b.L.push([mine ? 1 : 0, text, Math.round(now() * 60) / 60]); if (b.L.length > CAP) b.L.splice(0, b.L.length - CAP); };
  // a word from them, right now
  function push(id, text) { add(id, 0, text); box(id).n++; onNew(id, text); changed(id); }
  // an answer: a few minutes later, or in the morning when they sleep
  function later(id, text, min = 4) { const [a, b] = AWAKE[id], g = G(), h = g.hour; let at = now() + (min + (text.length % 5)) / 60; if (h < a) at = g.day * 24 + a + 0.2; else if (h >= b) at = (g.day + 1) * 24 + a + 0.2; (g.mq ||= []).push({ id, at, text }); }
  const used = (id, k) => G().sent?.day === G().day && !!G().sent[id + k], mark = (id, k) => { if (G().sent?.day !== G().day) G().sent = { day: G().day }; G().sent[id + k] = 1; };

  // ---------- work ----------
  const key = () => `${G().day}-${G().trips}`, offers = id => G().job || G().off?.k !== key() || !G().off.ids?.[id] ? [] : J.board().filter(o => o.from === id);
  function offer(id) {
    const L = J.board().filter(o => o.from === id), what = o => `${J.stop(o.to).to} ${low(J.CARGO[o.kind].name)}`; if (!L.length) return '';
    if (G().off?.k !== key() || !G().off.ids) G().off = { k: key(), ids: {} }; G().off.ids[id] = 1; const list = L.map((o, i) => i && L[i - 1].to === o.to ? low(J.CARGO[o.kind].name) : what(o)).join(', ');
    if (id !== 'baytar') { const s = turn(GIVER[id].one).replace('{}', list); return s[0].toLocaleUpperCase('az') + s.slice(1); }
    if (!T(id).tanis && !box(id).L.length) return `Salam. Mən Laləyəm, qəsəbənin baytarı. Nömrəni nənən verdi. Yüküm var: ${list}. Maşınla apara bilərsən?`;
    return L.length > 1 ? turn([`Bu gün göndərməli yüklərim var: ${list}. Hansını apararsan?`, `Yolun düşsə, yüküm var: ${list}.`, `Hazır yüklər: ${list}. Vaxtın var?`]) : turn([`Bir yüküm var: ${list}. Apararsan?`, `Yük hazırdır: ${list}. Vaxtın olsa, gəl.`]);
  }

  // ---------- the lift home ----------
  const ride = () => G().ride?.day === G().day ? G().ride : null, waits = () => ride()?.ph === 'wait';
  function askRide() {
    const g = G(), usual = [19, 18.5, 19.5, 19, 20][g.day % 5], at = Math.min(21, Math.max(usual, Math.ceil((g.hour + 0.4) * 2) / 2)), t = J.clock(at), n = lv('baytar'), first = !T('baytar').yol; g.ride = { id: 'baytar', day: g.day, at, ph: 'wait' };
    if (J.weather() === 'storm') return `Bu havada piyada getmək istəmirdim. ${t} kimi qurtarıram, klinikanın qabağında saxla.`;
    if (first) return `Ciddi deyirsən? Onda ${t} kimi qurtarıram. Evim qəsəbənin çıxışındadır, piyada yarım saat çəkir.`;
    if (love('baytar')) return turn([`${t} kimi. Tələsmə, mən onsuz da pəncərədən baxıram.`, `${t} kimi çıxıram. Yanındakı yer boş olsun.`, `${t}. Bu gün saat yavaş gedəcək.`]);
    return n > 2 ? turn([`${t} kimi qurtarıram. Peçi yandır, donuram.`, `${t} kimi. Yolda danışarıq.`]) : turn([`${t} kimi qurtarıram. Qapının qabağında saxla, çıxıram.`, `Bu gün ${t} kimi. Sağ ol, ayağım ağrıyırdı.`]);
  }

  // what we can write: k, words, small print under them, once a day unless free
  const HOW = {
    baytar: () => love('baytar') ? ['İndi yaxşıyam. Səndən əvvəl elə-belə idi.', 'Yorğunam, amma telefonu yanıma qoymuşam.', 'Pişik kreslonu tutub, sənin yerini. Gəl, qov.'] : ['Səhərdən ayaq üstəyəm. Sən necəsən?', 'Bir keçi klinikanı dağıtdı. Qalanı yaxşıdır.', 'Yaxşıyam. Sobanı yandırmışam, sakitlikdir.', 'Üç peyvənd, bir dişləmə. Adi gün.'],
    meteo: () => love('meteo') ? ['Yaxşıyam. Cədvələ səhv rəqəm yazdım, səni fikirləşirdim.', 'Külək güclüdür, çay istidir. Sən çatmırsan.'] : ['Yaxşıyam. Külək var, mən varam, bir də çaydan.', 'Cihazları qardan təmizləyirəm. Barmaqlarım donub, yazmaq çətindir.', 'Sakitəm. Bu gün radioda bir dəfə də çaşmadım.'],
    ferma: () => ['Şükür. Belim ağrıyır, amma inəklər bilmir.', 'Yaxşıyam, oğul. Çay içirəm, qar yağır.', 'Canım sağdır. Dizlərim hava proqnozu verir.'],
    bazar: () => ['Əla! Limonlar bir az turşdur, amma xasiyyətləri belədir.', 'Yaxşıyam. Bir kələm bütün gün mənə baxdı, axırda satdım.', 'Ayaqlarım ağrıyır, dilim ağrımır. Deməli, yaxşıyam.'],
    aptek: () => ['Yaxşıyam, sağ olun. Bu gün on bir nəfər öskürdü, sayıram.', 'Yaxşıyam. Rəfləri düzürəm. Siz necəsiniz, isti geyinmisiniz?', 'Sağ olun. Çay içirəm, üç dəqiqə qırx saniyə dəmləmişəm.'],
    poct: () => ['Yaxşıyam! Bu gün bir zərf əyri yapışdırılmışdı, düzəltdim.', 'Ayaqüstəyəm. Dörd məktub, bir bağlama, bir də banan şəkilli açıqca.', 'Əla. Möhürün tarixini dəyişdim, gün rəsmi olaraq başladı.'],
    tikinti: () => ['Yaxşı.', 'Taxta quruyur. Mən də.', 'Soba yanır. Bəsdir.'],
    qaraj: () => ['Əlim yağlıdır, qısa yazıram. Yaxşıyam.', 'Yaxşıyam. Bir motor var, yaxşı deyil.'],
  };
  function quick(id) {
    const g = G(), h = g.hour, L = [], q = (k, t, sub, o = {}) => { if (o.free || !used(id, k)) L.push({ k, t, sub }); }, j = g.job, n = lv(id); if (!can(id)) return L;
    for (const o of offers(id)) q('take:' + o.kind, TAKE[o.kind], `${J.stop(o.to).name}, ${o.base} ₼`, { free: true });
    if (id === 'baytar') {
      if (offers(id).length) q('no', 'Bu gün yox', '', { free: true }); else if (!j && T(id).tanis && h >= 8 && h < 21) q('is', 'İş var?');
      if (T(id).tanis) {
        if (waits()) { q('gecik', 'Bir az gecikəcəyəm'); q('gelmirem', 'Bu gün gələ bilmirəm', '', { free: true }); }
        else if (!ride() && h >= 8 && h < 20.9) q('gotur', 'Saat neçədə çıxırsan? Gəlim götürüm', 'evə aparmaq');
        if (n >= 3 && g.trips && h >= 17) q('catdim', 'Sağ-salamat çatdım');
        q('nece', 'Necəsən?'); if (g.dog && h < 21) q('it', 'İt bu gün az yeyib');
      }
    }
    if (id === 'meteo') { q('hava', 'Hava necə olacaq?', '', { free: g.sent?.wx !== J.weather() + g.day }); q('nece', 'Necəsən?'); }
    if (id === 'ferma') { q('nece', 'Necəsiniz, Həsən əmi?'); q('mal', 'İnəklər necədir?'); if (h < 21) q('axsam', 'Axşam evdəsiniz?'); }
    if (id === 'qaraj') { if (g.order) q('hisse', 'Hissə gəldi?'); if (g.cond < 92) q('qiymet', 'Təmir neçəyə başa gələr?'); q('nece', 'Necəsiniz, usta?'); }
    if (GIVER[id] && id !== 'baytar') { if (offers(id).length) q('no', 'Bu gün yox', '', { free: true }); else if (!j && T(id).tanis && h >= 8 && h < GIVER[id].open[1]) q('is', id === 'aptek' ? 'Aparılacaq dərman var?' : 'İş var?'); q('nece', id === 'aptek' ? 'Necəsiniz?' : 'Necəsən?'); }
    if (id === 'nene') { if (h >= 16) q('gec', 'Gec qalacağam, narahat olma'); q('lazim', 'Sənə nə lazımdır?'); if (j?.on) q('yol', 'Yoldayam, hər şey yaxşıdır'); }
    if (HOW[id] && id !== 'qaraj' && (id === 'baytar' || !GIVER[id]) && (h >= 20.5 && h < AWAKE[id][1] || id === 'meteo' && h < 4)) q('gece', id === 'ferma' ? 'Gecəniz xeyrə' : 'Gecən xeyrə');
    return L.slice(0, 5);
  }
  const SKY = { clear: 'açıq', snow: 'qarlı', fog: 'dumanlı', storm: 'çovğunlu', rain: 'yağışlı', sleet: 'sulu qarlı' };
  function answer(id, k) {
    const g = G(), n = lv(id), W = J.weather();
    if (k === 'nece') return turn(HOW[id]()); if (k === 'gece') return { baytar: love(id) ? turn(['Gecən xeyrə. Pərdəni çək, soyuq gəlməsin.', 'Sənə də. Yuxuda da yavaş sür.']) : 'Sənə də. Sobanı yoxla, yat.', meteo: love(id) ? 'Gecən xeyrə. Mən oyağam, işığım yanır.' : 'Sənə yaxşı yuxu, mənə yaxşı növbə.', ferma: 'Gecən xeyrə, oğul.' }[id];
    if (k === 'no' && g.off?.ids) g.off.ids[id] = 0;
    if (GIVER[id] && id !== 'baytar') return k === 'is' ? offer(id) || GIVER[id].none : turn(GIVER[id].no);
    if (id === 'baytar') {
      if (k === 'is') return offer(id) || 'Bu gün göndəriləcək heç nə yoxdur.'; if (k === 'no') { return turn(['Olar. Fikrini dəyişsən, yaz.', 'Eybi yox, gözləyər.']); }
      if (k === 'gotur') return askRide(); if (k === 'gecik') { g.ride.at = Math.min(21.5, g.ride.at + 0.5); return `Tələsmə, yol sürüşkəndir. ${J.clock(g.ride.at)} kimi gözləyirəm.`; }
      if (k === 'gelmirem') { g.ride.ph = 'off'; return W === 'storm' ? 'Olar. Çovğun keçənə qədər klinikada qalaram.' : 'Olar. Bir az gəzərəm, hava alaram.'; }
      if (k === 'catdim') return love(id) ? turn(['Şükür. İndi işığı söndürə bilərəm.', 'Bir söz bəs idi, sən üç yazdın. Sağ ol.']) : turn(['Yaxşı. Mən də radionu söndürürəm.', 'Eşitdim, rahat oldum. İsti geyin.']);
      if (k === 'it') return 'Su içirsə, qorxma. Axşam ilıq yemək ver, sabah da yeməsə, gətir baxım.';
    }
    if (k === 'hava') { (g.sent ||= { day: g.day }).wx = W + g.day; const f = J.forecast(), c = g.wx; return `İndi ${SKY[c[0][0]]}. ${Math.max(1, Math.round(f[1].in))} saata ${SKY[c[1][0]]} olacaq, sonra ${SKY[c[2][0]]}.${c.slice(0, 2).some(w => w[0] === 'storm') ? ' Aşırımdan uzaq dur.' : n > 1 ? ' Yolun açıqdır, şəhərli.' : ''}`; }
    if (k === 'mal') return turn(['Yeyirlər, baxırlar, yenə yeyirlər. Yaxşıdırlar.', 'Buz kimi havada isti nəfəs. Tövlə evdən istidir.', 'Biri bu gün vedrəni aşırdı. Adını demirəm, utanar.']);
    if (k === 'axsam') return g.hour >= 18 ? 'Evdəyəm. Qapı açıqdır, soba yanır.' : 'Altıdan sonra evdəyəm. Gəl, çay içərik.';
    if (k === 'hisse') return J.orderReady() ? 'Gəlib, rəfdədir. Maşını gətir, taxım.' : 'Yoldadır. Sabah səhər burada olar.';
    if (k === 'qiymet') return `Uzaqdan görə bilmirəm, amma ${Math.ceil((100 - g.cond) * J.FIX_PRICE)} manat kimi. Gətir baxım.`;
    if (k === 'gec') return turn(['Yaxşı, bala. İşığı söndürmürəm.', 'Yeməyin sobanın üstündədir. Yavaş sür.', 'Gözləyirəm. Papağını tax.']);
    if (k === 'lazim') return need() || turn(['Heç nə, bala. Sağ gəl, bəsdir.', 'Çörək var, odun var. Sən varsan.', 'Bir az vaxtın. Axşam otur yanımda.']);
    if (k === 'yol') return 'Allah qorusun. Əlini cibindən çıxart, sükanı tut.';
    return '';
  }

  // things they write by themselves, each of them once in the whole game
  const ONCE = [
    ['sam', 'nene', g => g.hour > 20 && g.hour < 23 && g.trips > 0, () => 'Şam yeməyin sobanın üstündədir. Soyusa, qızdır.'],
    ['cov', 'nene', g => J.weather() === 'storm' && g.hour > 8 && g.hour < 22, () => 'Pəncərədən heç nə görünmür. Harada olsan, orada dayan, bala.'],
    ['cov', 'baytar', () => J.weather() === 'storm' && T('baytar').radio !== undefined, () => 'Yoldasan? Çovğunda dayanmaq ayıb deyil. Çatanda yaz.'],
    ['ulduz', 'meteo', g => J.weather() === 'clear' && g.hour >= 21 && lv('meteo') >= 1, () => 'Buludlar getdi. Maşını saxla, başını qaldır.'],
    ['mal', 'ferma', g => g.trips > 7 && g.hour > 9 && g.hour < 18 && lv('ferma') >= 1, () => 'İnəklər uzanıb, hava düzələcək. Aylinə demə, inciyər.'],
  ];
  let wait = 0;
  const api = {
    can, quick, push, offers, get ride() { return ride(); }, get unread() { return Object.values(G().msg || {}).reduce((s, b) => s + b.n, 0); }, box: id => G().msg?.[id] || { L: [], n: 0 },
    typing: id => (G().mq || []).some(q => q.id === id && q.at - now() < 0.25), read(id) { const b = G().msg?.[id]; if (b?.n) { b.n = 0; changed(id); } },
    // newest first; the ones we never wrote to stand below
    list: () => TEXTERS.filter(can).sort((a, b) => (api.box(b).L.at(-1)?.[2] || 0) - (api.box(a).L.at(-1)?.[2] || 0)),
    send(id, k) {
      const q = quick(id).find(o => o.k === k); if (!q) return; add(id, 1, q.t + (/[?!]$/.test(q.t) ? '' : '.')); mark(id, k);
      if (k.startsWith('take:')) { const h = G().hour, V = GIVER[id], open = h >= 8 && h < V.open[1] && !(id === 'baytar' && ride()?.ph === 'done'); take(k.slice(5)); later(id, V.yes ? open ? turn(V.yes) : V.late : open ? turn(['Sağ ol. Hazırlayıram, içəri keç, götür.', 'Əla. Piştaxtanın yanına gəl, verim.']) : 'Sağ ol. Səhər səkkizdən sonra gəl, hazır olacaq.', 3); }
      else later(id, answer(id, k)); changed(id);
    },
    // we give the cargo back
    drop(on, id = 'baytar') { if (G().off?.ids) G().off.ids[id] = 0; add(id, 1, (on ? 'Yükü apara bilmədim. ' : 'Alınmır, bu dəfə apara bilmirəm. ') + (id === 'aptek' ? 'Bağışlayın.' : 'Bağışla.')); const V = GIVER[id]; if (!V) return changed(id); later(id, V.back ? V.back[on ? 1 : 0] : on ? 'Olur. Yükü yoldan götürtdürərəm. Özün sağsan?' : 'Eybi yox. Başqasını taparam.', 3); changed(id); },
    // free: we are out on the road or on foot and nothing else is happening
    tick(dt, free) {
      const g = G(), q = g.mq || []; for (let i = 0; i < q.length; i++) if (q[i].at <= now()) { const [m] = q.splice(i--, 1); push(m.id, m.text); }
      if (!free || (wait -= dt) > 0) return; wait = 1.5;
      // work is written about in the daytime, a little after the last delivery
      const r = ride(), leaving = r && r.ph !== 'off' && (r.ph !== 'wait' || g.hour > r.at - 1);
      if (!g.job && g.hour >= 8.1 && g.hour < 20) { // two of those who have something to send, in turn
        if (g.offAt?.[0] !== key()) { const B = J.board(), L = Object.keys(GIVER).filter(id => can(id) || id === 'baytar').filter(id => B.some(o => o.from === id)); g.offAt = [key(), now() + (g.trips || g.day > 1 ? 0.35 : 0.08), L.length < 3 ? L : [L[g.trips % L.length], L[(g.trips + 1) % L.length]]]; }
        else if (now() >= g.offAt[1]) { const Q = g.offAt[2] || (g.offAt[2] = []), id = Q[0]; if (id && near() !== id) { Q.shift(); g.offAt[1] = now() + 0.4; if (!(id === 'baytar' && leaving) && !(g.off?.k === key() && id in (g.off.ids || {})) && g.hour < GIVER[id].open[1]) { const t = offer(id); if (t) return push(id, t); } } }
      }
      const o = ONCE.find(o => !g.wrote?.[o[1] + o[0]] && can(o[1]) && o[2](g)); if (o && !q.length) { (g.wrote ||= {})[o[1] + o[0]] = 1; push(o[1], o[3]()); }
    },
  };
  return api;
}
