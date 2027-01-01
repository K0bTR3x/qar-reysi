// The opening is a film: video/intro.mp4, drawn by tools/film. The telephone call has its words here, so that another language can be added later.
const AT = 101.867; // where he answers
const CALL = [[1.7, 2.2, 'Nənə', 'Alo... Bala, sənsən?'], [4.0, 2.3, 'Sən', 'Mənəm, nənə. Səsin niyə belədir?'], [7.4, 3.0, 'Nənə', 'Baban bu səhər ayılmadı.'], [12.2, 3.4, 'Nənə', 'Çayını süzmüşdüm. Elə stolda soyudu.'], [16.8, 1.8, 'Sən', 'Gəlirəm, nənə.'], [19.2, 2.6, 'Nənə', 'Yavaş gəl. Yol qarlıdır.']];

export function makeIntro({ vol, say, done }) {
  const root = document.getElementById('intro'), skip = root.querySelector('.skip'), ring = root.querySelector('.ring'), v = document.createElement('video'); let alive = true, held = 0, line = -1;
  v.src = 'video/intro.mp4'; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.volume = vol(); root.prepend(v); root.hidden = false;
  const play = () => v.play().catch(e => { if (!alive || e.name === 'AbortError') return; if (e.name === 'NotAllowedError' && !v.muted) { v.muted = true; play(); } else finish(true); }); // without the film the game still begins
  v.onended = () => finish(false); v.onerror = () => finish(true);
  const kd = e => { if (e.code === 'Escape') { if (!e.repeat) held = 0.001; } else if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key) || e.target.closest?.('.skip') && (e.key === 'Enter' || e.key === ' ')) return; else v.muted = false; e.preventDefault(); e.stopImmediatePropagation(); };
  const ku = e => { if (e.code === 'Escape') held = 0; }, vis = () => { if (document.hidden) v.pause(); else play(); }, tap = () => { v.muted = false; };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); document.addEventListener('visibilitychange', vis); root.addEventListener('pointerdown', tap); skip.onclick = () => finish(true); play();

  function finish(skipped) {
    if (!alive) return; alive = false; removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); document.removeEventListener('visibilitychange', vis); root.removeEventListener('pointerdown', tap);
    v.onended = v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); ring.style.setProperty('--p', 0); say(); root.hidden = true; done(skipped);
  }
  return { finish, video: v, frame(dt) {
    if (!alive) return; v.volume = Math.min(1, Math.max(0, vol())); if (held) { held += dt; if (held > 0.8) return finish(true); } ring.style.setProperty('--p', Math.min(1, held / 0.8));
    const t = v.currentTime - AT, i = CALL.findIndex(([a, d]) => t >= a && t < a + d); if (i !== line) { line = i; if (i < 0) say(); else say(CALL[i][2], CALL[i][3]); }
  } };
}
