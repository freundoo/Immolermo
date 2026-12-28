// Bühne: fotorealistische Bildfolgen. Oben dreht sich die Villa, im Neubau-Abschnitt baut sich ein Mehrfamilienhaus (mfh*.webp) von selbst auf, sobald er im Bild ist. Beim Hochscrollen läuft es rückwärts.
{
const $ = i => document.getElementById(i), start = $('start'), neubau = $('neubau'), c = $('buehne'), x = c.getContext('2d', { alpha: false }), regler = $('tageszeit');
const WINKEL = 13, MITTE = 6, ENDE = WINKEL - 1, BAU = 20, phasen = [...$('phasen').children], ruhig = matchMedia('(prefers-reduced-motion:reduce)'), hochkant = matchMedia('(max-width:760px),(max-aspect-ratio:9/10)');
const bilder = {}, lade = n => bilder[n] ??= (() => { const i = new Image(); i.src = `bilder/${n}.webp`; const o = { i, da: false }; o.p = i.decode().then(() => { o.da = true; neu = true; }, () => { }); return o; })();
const nr = i => String(i).padStart(2, '0'), klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = t => t * t * (3 - 2 * t);
let W, H, neu = true, a = MITTE, ziel = MITTE, licht = ruhig.matches ? 1 : 0, letzte = 0, griff = null, bauGeladen = false, bauF = 0, bauZiel = 0, letztesY = scrollY, weg = 0, sperre = 0, intro = !ruhig.matches;

function mal(o, alpha) {
  if (!o?.da || alpha <= .003) return false;
  const b = o.i, q = b.naturalWidth / b.naturalHeight; let w, h, l, t;
  if (hochkant.matches) { w = Math.min(W / .66, H * .62 * q); if (w < W) w = W; h = w / q; l = W - w; t = Math.max(H * .3, H - h - (W < 760 ? 40 : 60)); }
  else { w = Math.max(W, H * q); h = w / q; l = (W - w) * .8 + W * .07; t = (H - h) * .72; }
  x.globalAlpha = Math.min(1, alpha);
  if (t > 0) x.drawImage(b, 0, 0, b.naturalWidth, 4, l, 0, w, t + 1);
  // Ränder mit gespiegeltem Bild füllen
  if (t + h < H) { x.save(); x.translate(0, 2 * (t + h) - 1); x.scale(1, -1); x.beginPath(); x.rect(l, t + h * .7, w, h * .3); x.clip(); x.drawImage(b, l, t, w, h); x.restore(); }
  if (l > 0) { x.save(); x.translate(2 * l + 1, 0); x.scale(-1, 1); x.drawImage(b, l, t, w, h); x.restore(); }
  x.drawImage(b, l, t, w, h); return true;
}
function gedreht(art, alpha) {
  // scharfes Einzelbild in der Mitte, sonst die nächsten beiden Winkel
  if (Math.abs(a - MITTE) < .04 && mal(bilder['gross_' + art], alpha)) return;
  const i = Math.floor(a), f = weich(klemm((a - i - .15) / .7)), A = bilder[art + nr(i)], B = bilder[art + nr(Math.min(WINKEL - 1, i + 1))];
  if (!A?.da || !B?.da) { mal(bilder['gross_' + art], alpha); return; }
  mal(A, alpha); mal(B, alpha * f);
}
function bild(ms) {
  requestAnimationFrame(bild);
  if (document.documentElement.dataset.seite) { letzte = 0; neu = true; return; }
  const s = start.getBoundingClientRect(), n = neubau.getBoundingClientRect(), oben = s.bottom > 72, unten = n.top < H + 72 && n.bottom > 72;
  if (!bauGeladen && n.top < H * 2.5) { bauGeladen = true; for (let i = 0; i < BAU; i++) lade('mfh' + nr(i)); lade('mfh_tag'); lade('mfh_abend'); }
  if (!unten) bauF = bauZiel = n.bottom <= 72 ? 1 : 0; // vorbei: fertig, noch nicht erreicht: leeres Grundstück
  else if (ruhig.matches) bauF = bauZiel = 1;
  if (!oben && !unten) { letzte = 0; return; }
  const dt = letzte ? Math.min(60, ms - letzte) : 16; letzte = ms;
  const lz = regler.value / 100, d1 = ziel - a, d2 = lz - licht;
  if (Math.abs(d1) > .002 || Math.abs(d2) > .002) { a += d1 * (ruhig.matches ? 1 : 1 - Math.exp(-dt / 110)); licht += d2 * (ruhig.matches ? 1 : 1 - Math.exp(-dt / (intro ? 1100 : 160))); neu = true; }
  else { intro = false; if (a !== ziel) { a = ziel; neu = true; } }
  if (unten && bauF !== bauZiel && bauDa()) { bauF = bauZiel > bauF ? Math.min(bauZiel, bauF + dt / 8000) : Math.max(bauZiel, bauF - dt / 4000); neu = true; }
  if (!neu) return; neu = false;
  x.globalAlpha = 1; x.fillStyle = '#0d0657'; x.fillRect(0, 0, W, H);
  if (oben && !(unten && n.top < H * .5)) { if (licht < .995) gedreht('tag', 1); gedreht('abend', weich(klemm(licht))); }
  else {
    const f = bauF, b = klemm(f / .84), q = b * BAU, i = Math.min(BAU - 1, Math.floor(q)), g = b >= 1 ? 1 : weich(klemm((q - i - .45) / .55));
    mal(bilder['mfh' + nr(i)], 1); mal(i + 1 < BAU ? bilder['mfh' + nr(i + 1)] : bilder.mfh_tag, g); mal(bilder.mfh_abend, weich(klemm((f - .86) / .1)));
    const st = [0, .18, .5, .74, 1];
    phasen.forEach((l, j) => { const k = klemm((b - st[j]) / (st[j + 1] - st[j])); l.style.setProperty('--f', k); l.classList.toggle('an', k > 0); });
  }
}
const bauDa = () => { for (let i = 0; i < BAU; i++) if (!bilder['mfh' + nr(i)]?.da) return false; return !!bilder.mfh_tag?.da && !!bilder.mfh_abend?.da; };
const mess = () => { const d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingQuality = 'high'; neu = true; };
new ResizeObserver(mess).observe(c); mess();
start.addEventListener('pointerdown', e => { if (!e.target.closest('a,input,label')) { griff = { x: e.clientX, z: ziel }; start.setPointerCapture(e.pointerId); } });
start.addEventListener('pointermove', e => { if (griff) ziel = klemm(griff.z - (e.clientX - griff.x) * (WINKEL - 1) / Math.min(700, W * .9), 0, ENDE); });
for (const n of ['pointerup', 'pointercancel']) start.addEventListener(n, () => { griff = null; ziel = Math.round(ziel); });
for (const n of ['input', 'change']) regler.addEventListener(n, () => { intro = false; neu = true; });
addEventListener('scroll', () => {
  neu = true; const y = scrollY, d = y - letztesY; letztesY = y; if (performance.now() < sperre) return;
  weg = d > 0 === weg > 0 ? weg + d : d; const n = neubau.getBoundingClientRect(), da = Math.min(n.bottom, innerHeight) - Math.max(n.top, 72);
  if (da > H * .45) { if (weg > 0) bauZiel = 1; else if (weg < -60) bauZiel = 0; }
}, { passive: true });
// Über das Menü angesprungen: immer von vorn aufbauen
document.addEventListener('click', e => { if (e.target.closest?.('a[href="#neubau"]')) { sperre = performance.now() + 2500; weg = 0; setTimeout(() => { bauF = 0; bauZiel = 1; neu = true; }, 700); } });
phasen.forEach((l, j) => l.firstElementChild.addEventListener('click', () => { sperre = performance.now() + 900; weg = 0; bauZiel = [.16, .42, .63, 1][j]; if (ruhig.matches) bauF = bauZiel; neu = true; }));
Promise.all([lade('gross_tag').p, lade('gross_abend').p]).then(async () => {
  if (bilder.gross_tag.da && bilder.gross_abend.da) { document.documentElement.classList.add('d3'); requestAnimationFrame(bild); }
  // Drehbilder von der Mitte nach außen nachladen
  for (const art of ['abend', 'tag']) for (let k = 0; k < WINKEL; k++) { const i = MITTE + (k % 2 ? 1 : -1) * Math.ceil(k / 2); await lade(art + nr(i)).p; }
});
}
