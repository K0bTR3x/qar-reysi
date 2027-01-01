// Talking face to face: the words of the person at the bottom of the screen, our answers under them.
// open(person, words, context, { act, work, end }): act plays a gesture, work puts the parcel in our hands, end puts everything back.
const CPS = 46, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export function makeTalk(box, { touch }) {
  const who = box.querySelector('b'), text = box.querySelector('p'), list = box.querySelector('.opts'), more = box.querySelector('.more');
  more.textContent = touch ? 'Davam etmək üçün toxunun' : 'Davam etmək üçün klikləyin və ya F basın';
  let on = null, queue = [], opts = [], line = '', shown = 0, full = true, sel = 0, since = 0;
  const rank = box.querySelector('.rank'), HEART = 'M10 18 2 10 2 5 5.5 2 10 5 14.5 2 18 5 18 10Z', STAR = 'M10 1 12.7 7.1 19 7.7 14.2 12 15.7 18.5 10 15.1 4.3 18.5 5.8 12 1 7.7 7.3 7.1Z'; let was = '';
  // hearts or stars next to the name; the newest one grows in when we come closer
  function bond() {
    const b = on.w.bond?.(on.c); rank.hidden = !b; if (!b) return; const k = b.star + '|' + b.n; if (k === was) return; const up = was && b.n > +was.split('|')[1]; was = k; rank.classList.toggle('star', b.star);
    rank.innerHTML = `<span aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 20 20" class="${i <= b.n ? 'on' : ''}${up && i === b.n ? ' new' : ''}"><path d="${b.star ? STAR : HEART}"/></svg>`).join('')}</span><i></i>`;
    rank.lastChild.textContent = b.t; rank.setAttribute('aria-label', `${b.n} ${b.star ? 'ulduz' : 'ürək'}, ${b.t}`);
  }
  const draw = () => { const n = Math.floor(shown); text.firstChild.textContent = line.slice(0, n); text.lastChild.textContent = line.slice(n); };
  // { order: id } pays for a part, { serve: kind } hands the car over to the mechanic and ends the talk
  function speak(s) { const [act, t] = Array.isArray(s) ? s : ['', s]; line = t; shown = calm ? t.length : 0; full = false; opts = []; list.replaceChildren(); more.hidden = true; draw(); on.h.act(act); if (calm) finish(); }
  // the whole line is there: show the answers, or wait for a click if more is coming
  // one subject between one delivery and the next, then the person goes back to work
  const stamp = c => c.G.day + '.' + c.G.trips, left = ({ T, G } = on.c) => T.gun === stamp({ G }) ? 1 - T.say : 1, open = t => (t.again || !on.c.T[t.id]) && !(t.once && on.c.once?.[t.id]) && (t.lv || 0) <= (on.w.bond?.(on.c).n ?? 5) && (t.free || left() > 0);
  const fresh = () => on.w.first.find(t => open(t) && !(t.alone && on.had) && (!t.when || t.when(on.c)));
  function finish() {
    shown = line.length; full = true; draw(); since = performance.now(); if (on.leaving) { more.hidden = false; return; } if (queue[0]?.deal) queue = [on.w.page(on.c, queue[0]).find(s => s.ask)]; if (queue[0]?.wait) return next(); if (queue.length ? !queue[0].ask : on.give || fresh()) { more.hidden = false; return; }
    opts = queue.length ? queue.shift().ask.map(([t, steps, keep, warm]) => ({ t, go: () => { if (keep) on.c.T[on.id] = keep; if (warm) on.c.T.isti = (on.c.T.isti || 0) + warm; if (keep || warm) { on.h.save(); bond(); } queue.unshift(...steps); next(); } })) : hub(); sel = 0;
    list.replaceChildren(...opts.map((o, i) => { const b = document.createElement('button'), k = document.createElement('kbd'); k.textContent = i + 1; if (!touch) b.append(k); b.append(o.t); b.onclick = () => pick(i); b.onpointerenter = () => mark(i); return b; })); mark(0); since = performance.now();
  }
  const mark = i => { sel = i; [...list.children].forEach((b, k) => b.classList.toggle('on', k === i)); };
  function pick(i) { const o = opts[i]; if (o) { opts = []; o.go(); } }
  function begin(t) { on.id = t.id; if (!t.once) on.c.T[t.id] = on.c.T[t.id] || 1; else (on.c.once ||= {})[t.id] = 1; // once: only for this visit, nothing is kept
    if (!t.free) { const T = on.c.T, s = stamp(on.c); if (T.gun !== s) { T.gun = s; T.say = 0; } T.say++; } t.begin?.(on.c); queue = [...t.steps(on.c)]; on.h.save(); bond(); next(); }
  function hub() {
    const { w, c } = on, L = c.job === 'here' ? [] : (w.topicsFor?.(c) || w.topics).filter(t => open(t) && (!t.when || t.when(c))).slice(0, w.show || 2).map(t => ({ t: t.q, go: () => begin(t) }));
    const O = [w.work(c)].flat().filter(o => o && !on.asked); for (const o of O.reverse()) L.unshift({ t: o.t, go: () => { on.asked = !o.again; on.give = !!o.give; queue = [...o.steps]; next(); } }); if (w.brew?.(c)) L.push({ t: 'Çay içək?', go: () => { const h = on.h; close(); h.tea(); } }); return [...L, { t: typeof w.bye === 'function' ? w.bye(c) : w.bye, go: () => { if (!w.farewell || !on.paid && !w.always) return end(); on.leaving = true; queue = []; speak(w.farewell(c)); } }];
  }
  function next() {
    if (on.leaving) return end(); const s = queue[0]; on.waiting = false;
    if (s?.wait) { if (on.h.ready()) { queue.shift(); return next(); } on.waiting = true; more.hidden = true; return; }
    if (s?.deal || s?.goto) { queue = [...on.w.page(on.c, s)]; return next(); }
    if (s?.take) { on.h.take(s.take); queue.shift(); return next(); }
    if (s?.order) { on.h.order(s.order); queue.shift(); return next(); }
    if (s?.serve) { const h = on.h; close(); return h.serve(s.serve); }
    if (s?.meal) { const h = on.h; close(); return h.meal(s.meal, s.free); }
    if (s?.end) return end();
    if (s?.run) { s.run(on.c); on.h.save?.(); bond(); queue.shift(); return next(); }
    if (s?.leave) { on.leaving = true; queue = []; return speak(on.w.farewell(on.c)); }
    if (s?.see) { on.h.see(); queue.shift(); return next(); }
    if (s?.pay) { on.h.pay(); on.c.job = ''; on.paid = true; queue.shift(); return next(); }
    if (s?.give) { on.give = true; queue.shift(); return next(); }
    if (queue.length) return speak(queue.shift()); if (on.give) { const h = on.h; close(); return h.work(); } const f = fresh(); if (f) { on.had = true; return begin(f); } finish();
  }
  function close() { on = null; box.hidden = true; }
  function end() { const h = on.h; close(); h.end(); }
  function tap() { if (!on) return; if (!full) finish(); else if (!opts.length) next(); }
  box.addEventListener('click', e => { if (!e.target.closest('.opts')) tap(); });
  return {
    get on() { return !!on; }, get speaking() { return !!on && !full; }, get opts() { return opts.map(o => o.t); }, get line() { return line; }, end, pick, tap,
    open(w, c, h) { on = { w, c, h, id: '' }; queue = []; who.textContent = w.who; was = ''; bond(); box.hidden = false; if (c.line) speak(c.line); else if (fresh()) next(); else speak(!c.job && w.tired && left() < 1 ? w.tired(c) : w.hello(c)); },
    update(dt) { if (on?.waiting && performance.now() - since > 1800 && on.h.ready()) return next(); if (!on || full) return; const at = line[Math.floor(shown) - 1]; shown += dt * CPS * (at === '.' || at === '?' || at === '!' ? 0.12 : at === ',' ? 0.3 : 1); if (shown >= line.length) finish(); else draw(); },
    key(e) {
      const k = e.code, n = /^(Digit|Numpad)([1-9])$/.exec(k)?.[2]; if (!on || e.repeat) return !!on;
      if (k === 'Escape') end(); else if (n) pick(n - 1); else if (opts.length && (k === 'ArrowDown' || k === 'KeyS')) mark((sel + 1) % opts.length); else if (opts.length && (k === 'ArrowUp' || k === 'KeyW')) mark((sel + opts.length - 1) % opts.length);
      else if (k === 'KeyF' || k === 'Enter' || k === 'Space') opts.length ? performance.now() - since > 350 && pick(sel) : tap(); // someone hurrying through the text must not answer by accident
      else return false; return true;
    },
  };
}
