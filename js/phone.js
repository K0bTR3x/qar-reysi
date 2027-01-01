// The in-game phone: home screen, messages (work comes through them, see sms.js), contacts, camera and gallery. Map and settings live in it too, drawn by main.js.
import * as T from './track.js';
import * as J from './trip.js';
import { WEATHER, isNight } from './env.js';
import { BOARDS } from './board.js';
import * as EV from './needs.js';
import { cargoIcon, appIcon, uiIcon, portrait, wallpaper } from './art.js';

const $ = id => document.getElementById(id), az = (n, d = 1) => n.toFixed(d).replace('.', ','), money = n => Math.round(n) + ' ₼';
const APPS = [['msgs', 'Mesajlar'], ['people', 'Kontaktlar'], ['camera', 'Kamera'], ['gallery', 'Qalereya'], ['map', 'Xəritə'], ['set', 'Ayarlar']], MAX = 24;
const km = (a, b) => az(J.roadKm(a, b)) + ' km';
const clean = t => t.replace(/[<>&]/g, '');

// o: from() road sample of the car, state(), change(app, before), sms, route(id), help(), dropped(), store
export function makePhone(o) {
  let app = '', under = '', html = '', photos = o.store.get('photos', []), wall = o.store.get('wall', 0), ask = '';
  if (!Array.isArray(photos)) photos = [];
  const root = $('phone'), page = $('p-app'), head = (t, c) => `<header class="hd" style="--c:${c}"><h2>${t}</h2></header>`, btn = (a, t, c = '') => `<button data-a="${a}" class="${c}">${t}</button>`;
  const seen = () => J.STOPS.filter(s => J.PEOPLE[s.id]);

  function steps(j) {
    const a = J.stop(j.from), b = J.stop(j.to);
    const w = j.on ? j.where : '', who = J.PEOPLE[j.from]?.who || a.name;
    return `<ol class="steps"><li class="${j.on ? 'done' : 'now'}"><b>${a.from} götür</b>${j.on ? 'Götürülüb' : `${who} sizi içəridə gözləyir, ${km(o.from(), a.i)}`}</li><li class="${w === 'boot' || w === 'table' ? 'done' : j.on ? 'now' : ''}"><b>Baqaja qoy</b>${w === 'table' ? 'Hazırdır' : w === 'boot' ? 'Yük baqajdadır' : 'Maşının arxasında G basın'}</li><li class="${w === 'boot' || w === 'table' ? 'now' : ''}"><b>${b.to} çatdır</b>${w === 'table' ? `Yük masadadır, sahibinə xəbər verin` : j.on ? `Buradan ${km(o.from(), b.i)}, yük ${Math.round(j.cond)}% salamatdır` : `Oradan ${az(j.km)} km`}</li></ol>`;
  }
  const dot = n => n ? `<u class="dot">${n}</u>` : '', when = at => { const d = Math.floor(at / 24); return d === J.G.day ? J.clock(at % 24) : d === J.G.day - 1 ? 'dünən' : 'gün ' + d; };
  // the newest unread word stands on the home screen
  const last = () => { const id = o.sms.list().find(q => o.sms.box(q).n); if (!id) return '<span class="strip none">Hazırda işiniz yoxdur</span>'; return `<button class="strip" data-a="chat:${id}"><i class="face">${portrait(J.PEOPLE[id].look)}</i><span><b>${J.PEOPLE[id].who}</b><em>${clean(o.sms.box(id).L.at(-1)[1])}</em></span></button>`; };
  const PAGE = {
    home() {
      const G = J.G, w = J.weather(), p = photos.find(q => q.id === wall), j = G.job;
      return `<div class="wall">${p ? `<img src="${p.d}" alt="">` : wallpaper(G.hour, w !== 'clear' && w !== 'snow')}</div><div class="clock"><b>${J.clock()}</b>Gün ${G.day}. ${WEATHER[w].name}, ${o.temp()}°</div>
        ${j ? `<button class="strip" data-a="chat:${j.from}">${cargoIcon(j.kind)}<span><b>${j.on ? J.stop(j.to).to + ' çatdır' : J.stop(j.from).from + ' götür'}</b>${J.CARGO[j.kind].name}, ${money(J.payNow())}</span></button>` : last()}
        <div class="apps">${APPS.map(([k, n]) => `<button data-a="${k}">${appIcon(k)}${n}${k === 'msgs' ? dot(o.sms.unread) : ''}</button>`).join('')}</div>`;
    },
    msgs() {
      const L = o.sms.list(); return head('Mesajlar', '#3d7fa6') + (L.length ? L.map(id => { const p = J.PEOPLE[id], b = o.sms.box(id), m = b.L.at(-1); return `<button class="rw th ${b.n ? 'new' : ''}" data-a="chat:${id}"><i class="face">${portrait(p.look)}</i><span><b>${p.who}</b><em>${m ? (m[0] ? 'Siz: ' : '') + clean(m[1]) : p.role}</em></span><small>${m ? when(m[2]) : ''}${dot(b.n)}</small></button>`; }).join('') : '<p>Hələ mesaj yoxdur.</p>');
    },
    chat(id) {
      o.sms.read(id); const p = J.PEOPLE[id], b = o.sms.box(id), j = J.G.job?.from === id ? J.G.job : null, Q = o.sms.quick(id); let day = 0;
      const log = b.L.map(([me, t, at]) => { const d = Math.floor(at / 24), h = d !== day ? `<span class="day">${d === J.G.day ? 'Bu gün' : d === J.G.day - 1 ? 'Dünən' : 'Gün ' + d}</span>` : ''; day = d; return `${h}<div class="bb ${me ? 'me' : ''}">${clean(t)}<time>${J.clock(at % 24)}</time></div>`; }).join('');
      const card = j ? `<details class="job" ${ask === 'drop' ? 'open' : ''}><summary>${cargoIcon(j.kind)}<span><b>${j.on ? J.stop(j.to).to + ' çatdır' : 'Götür: ' + J.CARGO[j.kind].name}</b>${J.CARGO[j.kind].note}</span><strong>${money(J.payNow())}</strong></summary>${steps(j)}<div class="row">${btn('map', 'Yolu göstər', 'go')}${btn('drop', ask === 'drop' ? 'Dəqiq imtina edirsiniz?' : j.on ? `İmtina et, cərimə ${J.DROP_FEE} ₼` : 'İmtina et')}</div></details>` : '';
      const N = id === 'nene' ? EV.list() : [], todo = N.length ? `<details class="job" open><summary>${EV.GOODS[N[0]] && N[0] === 'odun' ? uiIcon('odun') : cargoIcon(N[0])}<span><b>Evə lazımdır</b>${N.length} şey</span></summary>${N.map(k => { const g = EV.GOODS[k], w = EV.where(k); return `<button class="rw" data-a="route:${w ? 'nene' : g.shop}"><i class="ic">${k === 'odun' ? uiIcon('odun') : cargoIcon(k)}</i><span><b>${g.list}</b>${w ? 'Alınıb, evə aparın' : `${J.stop(g.shop).name}, ${g.price} ₼`}</span><small>${w ? '' : EV.when(k)}${J.G.way === (w ? 'nene' : g.shop) ? '<br>yol çəkilib' : ''}</small></button>`; }).join('')}</details>` : '';
      return `<header class="ch"><i class="face">${portrait(p.look)}</i><button data-a="person:${id}"><b>${p.who}</b>${o.sms.typing(id) ? 'yazır...' : p.role}</button></header>${card}${todo}<div class="log" role="log">${log || '<p class="day">Hələ yazışmamısınız</p>'}${o.sms.typing(id) ? '<div class="bb wr"><i></i><i></i><i></i></div>' : ''}</div><div class="qk">${Q.map((q, i) => `<button data-a="say:${id}:${q.k}"><kbd>${i + 1}</kbd><span>${q.t}${q.sub ? `<small>${q.sub}</small>` : ''}</span></button>`).join('') || '<p>Hələlik yazmağa söz yoxdur.</p>'}</div>`;
    },
    people() {
      return head('Kontaktlar', '#2f8a61') + `<button class="rw" data-a="help"><i class="ic">${uiIcon('help')}</i><span><b>Yol xilasetməsi</b>Sizi qaraja gətirir</span></button>` + seen().map(s => { const p = J.PEOPLE[s.id]; return `<button class="rw" data-a="person:${s.id}"><i class="face">${portrait(p.look)}</i><span><b>${p.who}</b>${p.role}<small>${s.name}</small></span></button>`; }).join('');
    },
    person(id) {
      const s = J.stop(id), p = J.PEOPLE[id];
      return `<div class="big">${portrait(p.look)}<div><h2>${p.who}</h2>${p.role}. ${s.name}, ${km(o.from(), s.i)}</div></div><blockquote>${talk(id)}</blockquote><div class="row">${o.sms.can(id) ? btn('chat:' + id, 'Mesaj yaz', 'go') : ''}${btn('route:' + id, J.G.way === id ? 'Marşrutu sil' : 'Marşrut çək', o.sms.can(id) ? '' : 'go')}</div>`;
    },
    help() {
      const drive = o.state() === 'drive', lost = J.G.job?.on; return head('Yol xilasetməsi', '#c23b27') + `<div class="top">${uiIcon('help')}<div><b>${money(Math.min(J.G.money, J.RESCUE))}</b>Maşın qaraja aparılır, siz səhərə qədər isinirsiniz.</div></div>${lost ? '<p><b>Maşındakı yük itəcək.</b></p>' : ''}<div class="row">${drive ? btn('callhelp', 'Xilasetməni çağır', 'go') : '<p>Bu xidmət yalnız yolda lazım olur.</p>'}</div>`;
    },
    gallery() {
      return head('Qalereya', '#b88a1c') + (photos.length ? `<div class="grid">${photos.map((p, i) => `<button data-a="photo:${p.id}" aria-label="Şəkil ${i + 1}, ${p.p}"><img src="${p.d}" alt=""></button>`).join('')}</div>` : `<div class="empty">${appIcon('camera')}<p>Hələ şəkil yoxdur.</p>${btn('camera', 'Kameranı aç', 'go')}</div>`);
    },
    photo(id) {
      const p = photos.find(q => q.id === +id); if (!p) return PAGE.gallery();
      return head(p.p, '#b88a1c') + `<img class="full" src="${p.d}" alt="${p.p}"><p>${p.t}</p><div class="row">${btn('wall:' + p.id, wall === p.id ? 'Fondan götür' : 'Fon et', 'go')}${btn('del:' + p.id, ask === 'del' ? 'Dəqiq silinsin?' : 'Sil')}</div>`;
    },
  };
  // what a contact says on the phone; built from the real state of the game
  function talk(id, here) {
    const j = J.G.job, s = J.stop(id), L = J.board().filter(q => q.from === id), w = J.weather(), n = isNight(J.G.hour), hi = w === 'storm' ? 'Çovğundur, ehtiyatlı olun.' : w === 'fog' ? 'Duman var, yavaş sürün.' : here ? 'Xoş gəldiniz!' : n ? 'Bu saatda yoldasınız?' : 'Salam, eşidirəm.';
    if (j?.from === id && !j.on) return `${hi} ${J.CARGO[j.kind].name} hazırdır, gəlib götürün.`; if (j?.to === id) return `${hi} ${j.on ? 'Yükü gözləyirəm.' : `${J.CARGO[j.kind].name} üçün əvvəl ${J.stop(j.from).to} getməlisiniz.`}`;
    if (id === 'nene') return here ? (n ? 'Gəldin? Yatmamışdım, yuxum gəlmirdi.' : 'Ayaqqabını çırp, içəri qar gətirmə. Soba yanır.') : w === 'storm' ? 'Ay bala, bu havada yola çıxma.' : 'Yavaş sür. Gec qalsan, işığı söndürmürəm.';
    if (id === 'restoran') return `${w === 'storm' ? 'Bu havada hara? Keç, əyləş, isin.' : 'Keç, əyləş.'} Çay dəmdədir, şorba da qaynayır.`;
    if (s.type === 'fuel') return `${hi} Yanacaq var, litri ${J.FUEL_PRICE} ₼.`; if (id === 'qaraj' && J.G.order) return J.orderReady() ? `${hi} Hissə buradadır. Maşını gətir, taxım.` : `${hi} Hissə yoldadır, sabah səhər gələr.`; if (s.type === 'home') return `${hi} ${J.G.cond > 85 ? 'Maşın saz görünür.' : `Maşın ${Math.round(J.G.cond)}% salamatdır, gətirin baxım.`}`;
    if (L.length) return `${hi} ${j ? 'Göndəriləcək yüküm var, əvvəl əlinizdəkini bitirin.' : `Göndəriləcək yüküm var: ${L.map(q => J.CARGO[q.kind].name.toLowerCase()).join(', ')}.`}`;
    return `${hi} Hazırda göndəriləcək yüküm yoxdur.`;
  }
  const draw = focus => {
    const [k, v] = app.split(':'), h = PAGE[k]?.(v) ?? ''; if (h === html && !focus) return; html = h; const more = page.querySelector('details')?.open;
    const L = [...page.querySelectorAll('button')], at = L.indexOf(document.activeElement); page.innerHTML = h; page.className = 'pg ' + k; if (k === 'chat') { const g = page.querySelector('.log'), d = page.querySelector('details'); if (d && more) d.open = true; g.scrollTop = g.scrollHeight; }
    const N = page.querySelectorAll('button'); if (focus) { page.scrollTop = 0; (page.querySelector(k === 'chat' ? '.qk button' : '.go') || (k === 'home' ? page.querySelector('.apps button') : N[0]))?.focus({ preventScroll: true }); } else if (at >= 0) N[Math.min(at, N.length - 1)]?.focus({ preventScroll: true });
  };
  const api = {
    get app() { return app; }, get photos() { return photos; }, draw: () => app && draw(), talk,
    open(a) {
      const was = app; app = a; ask = ''; const k = a.split(':')[0], bd = BOARDS.includes(k); if (bd && !BOARDS.includes(was)) under = was; root.hidden = false; root.className = bd ? 'wide ' + k : k === 'camera' ? 'cam' : ''; document.body.classList.add('phone');
      page.hidden = bd || k === 'camera'; $('p-bag').hidden = k !== 'bag'; document.querySelectorAll('#bdTabs [data-b]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.b === k); b.hidden = o.state() === 'menu' && b.dataset.b !== 'set'; }); $('p-map').hidden = k !== 'map'; $('p-set').hidden = k !== 'set'; $('p-cam').hidden = k !== 'camera'; $('phScr').hidden = k === 'camera'; html = ''; page.innerHTML = '';
      if (k === 'camera') $('camLast').innerHTML = photos[0] ? `<img src="${photos[0].d}" alt="">` : appIcon('gallery');
      if (!page.hidden) draw(true); o.change(a, was); if (k === 'camera') $('camShot').focus({ preventScroll: true });
    },
    close() { if (!app) return; const was = app; app = ''; root.hidden = true; document.body.classList.remove('phone'); document.activeElement?.blur(); o.change('', was); },
    toggle(a) { app === a || (a === 'home' && app) ? api.close() : api.open(a); },
    // from one board to the next, in a circle
    side(d) { if (o.state() === 'menu') return; api.open(BOARDS[(BOARDS.indexOf(app) + d + BOARDS.length) % BOARDS.length]); },
    back() { const [k, v] = app.split(':'); if (BOARDS.includes(k)) return under ? api.open(under) : api.close(); if (k === 'home' || o.state() === 'menu') return api.close(); api.open(v === undefined ? (k === 'help' ? 'people' : 'home') : { chat: 'msgs', person: 'people', photo: 'gallery' }[k]); },
    // keeps the newest photos on this device; says so when the browser has no room left
    add(d, p) { const id = (photos[0]?.id || 0) + 1; photos = [{ id, d, p, t: `Gün ${J.G.day}, ${J.clock()}. ${WEATHER[J.weather()].name}` }, ...photos].slice(0, MAX); const ok = o.store.set('photos', photos); $('camLast').innerHTML = `<img src="${d}" alt="">`; return ok; },
    key(e) {
      const c = e.code; if (BOARDS.includes(app)) { if (c === 'KeyQ' || c === 'KeyE') { if (!e.repeat) api.side(c === 'KeyQ' ? -1 : 1); return true; } const own = { bag: 'KeyI', map: 'KeyM', set: 'KeyO' }[app]; if (c === own) { if (!e.repeat) api.close(); return true; } } if (c === 'Escape' || c === 'Backspace') { api.back(); return true; }
      if (app.startsWith('chat:') && /^(Digit|Numpad)[1-6]$/.test(c)) { if (!e.repeat) page.querySelectorAll('.qk button')[+c.at(-1) - 1]?.click(); return true; } if (c === 'KeyJ' && /^(chat|msgs)/.test(app)) { if (!e.repeat) api.close(); return true; }
      const cam = app === 'camera'; if (cam && c === 'Enter' && document.activeElement?.closest?.('#p-cam') !== $('camOut')) { if (!e.repeat) o.shoot(); return true; }
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c]; if (!d) return false;
      const A = document.activeElement; if (d[0] && A?.type === 'range') return false;
      const all = [...root.querySelectorAll('button,input,summary')].filter(b => b.offsetParent && !b.disabled), r = A && root.contains(A) ? A.getBoundingClientRect() : null; if (!r) { all[0]?.focus(); return true; }
      const x = r.left + r.width / 2, y = r.top + r.height / 2; let best = null, bd = 1e9;
      for (const b of all) { if (b === A) continue; const q = b.getBoundingClientRect(), dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom), cx = q.left + q.width / 2 - x, cy = q.top + q.height / 2 - y, f = cx * d[0] + cy * d[1]; if (f < 4) continue; const s = (d[0] ? Math.abs(cx) + dy * 4 : Math.abs(cy) + dx * 3); if (s < bd) { bd = s; best = b; } }
      best?.focus(); best?.scrollIntoView({ block: 'nearest' }); return true;
    },
  };
  page.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return; const [k, v] = a.split(':');
    if (k === 'say') { o.sms.send(v, a.slice(k.length + v.length + 2)); return draw(true); } if (k === 'callhelp') { api.close(); return o.help(); }
    if (k === 'route') { o.route(v); return draw(true); }
    if (k === 'drop') { if (ask !== 'drop') { ask = 'drop'; return draw(); } ask = ''; const on = J.G.job?.on, from = J.G.job?.from; J.drop(); o.sms.drop(on, from); J.save(); o.dropped(); return draw(true); }
    if (k === 'wall') { wall = wall === +v ? 0 : +v; o.store.set('wall', wall); return draw(); }
    if (k === 'del') { if (ask !== 'del') { ask = 'del'; return draw(); } photos = photos.filter(p => p.id !== +v); o.store.set('photos', photos); return api.open('gallery'); }
    api.open(a);
  });
  $('phBack').onclick = () => api.back(); $('phHome').onclick = () => o.state() === 'menu' ? api.close() : api.open('home'); $('phOff').onclick = () => api.close();
  $('bdTabs').onclick = e => { const b = e.target.closest('[data-b]'); if (b) api.open(b.dataset.b); }; $('bdBack').onclick = () => api.back();
  $('camOut').onclick = () => api.back(); $('camShot').onclick = () => o.shoot(); $('camLast').onclick = () => api.open('gallery');
  return api;
}
