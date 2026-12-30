// Bühne: fotorealistische Bildfolgen. Oben zeigt die Villa den Weg zum Verkauf in fünf Schritten (tag, foto, besuch, verkauft, key), von selbst und in Dauerschleife. Am Computer lässt sie sich drehen, auf dem Handy läuft stattdessen der Film weg.mp4. Weiter unten im Neubau-Abschnitt, baut sich ein Mehrfamilienhaus (mfh*.webp) von selbst auf, sobald er im Bild ist. Es läuft nie rückwärts: Ist der Abschnitt aus dem Bild, beginnt es beim nächsten Mal wieder beim Grundstück.
{
const $ = i => document.getElementById(i), start = $('start'), neubau = $('neubau'), c = $('buehne'), x = c.getContext('2d', { alpha: false }), film = $('wegfilm'), halt = $('halt');
const SCHRITT = [['tag', 'Wert einschätzen', 'Wir lernen Ihr Haus kennen und sagen Ihnen, was es wert ist.'], ['foto', 'Fotos machen', 'Gute Bilder zeigen Ihr Haus von seiner besten Seite.'], ['besuch', 'Besichtigungen führen', 'Wir wählen Interessenten aus und zeigen ihnen Ihr Haus.'], ['verkauft', 'Verkauft', 'Wir verhandeln den Preis und bereiten den Notartermin vor.'], ['key', 'Schlüssel übergeben', 'Der Kaufpreis ist bezahlt, die neuen Eigentümer ziehen ein.']], stationen = [...$('stationen').children];
// Je Blickwinkel: Lage des Blitzes und der Menschen im Bild (x, y von 0 bis 1)
const PUNKT = /*PUNKTE*/[[0.5849, 0.6945, 0.5289, 0.7009], [0.5556, 0.6936, 0.5073, 0.6987], [0.527, 0.692, 0.4868, 0.6961], [0.4994, 0.6898, 0.4676, 0.693], [0.4732, 0.687, 0.4498, 0.6895], [0.4485, 0.6836, 0.4335, 0.6857], [0.4256, 0.6797, 0.419, 0.6816], [0.4047, 0.6754, 0.4062, 0.6772], [0.386, 0.6708, 0.3952, 0.6726], [0.3695, 0.6658, 0.386, 0.6679], [0.3553, 0.6606, 0.3787, 0.6631], [0.3435, 0.6552, 0.3731, 0.6582], [0.334, 0.6497, 0.3693, 0.6533]]/*ENDE*/;
const MITTE = 6, VON = 2, BIS = 10, BAU = 20, phasen = [...$('phasen').children], ruhig = matchMedia('(prefers-reduced-motion:reduce)'), hochkant = matchMedia('(max-width:760px),(max-aspect-ratio:9/10)');
const bilder = {}, lade = n => bilder[n] ??= (() => { const i = new Image(); i.src = `bilder/${n}.webp`; const o = { i, da: false }; o.p = i.decode().then(() => { o.da = true; neu = true; }, () => { }); return o; })();
const nr = i => String(i).padStart(2, '0'), klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = t => t * t * (3 - 2 * t);
let W, H, neu = true, a = MITTE, ziel = MITTE, schritt = 0, ist = 0, blitz = 0, spielt = !ruhig.matches, warte = 0, letzte = 0, griff = null, bauGeladen = false, bauF = 0, bauZiel = 0;

function mal(o, alpha, kamera) {
  if (!o?.da || alpha <= .003) return false;
  const b = o.i, q = b.naturalWidth / b.naturalHeight; let w, h, l, t;
  if (hochkant.matches) { w = Math.min(W / .66, H * .62 * q); if (w < W) w = W; h = w / q; l = W - w; t = Math.max(H * .3, H - h - (W < 760 ? 40 : 60)); }
  else { w = Math.max(W, H * q); h = w / q; l = (W - w) * .8 + W * .07; t = (H - h) * .72; }
  if (kamera) { // zu den Menschen hinfahren
    if (hochkant.matches) t = Math.max(H * .28, H - h - 110);
    const f = weich(klemm(Math.min(ist, 5 - ist))), n = weich(klemm(Math.min(ist - 3, 5 - ist))), z = 1 + f * (hochkant.matches ? .4 : .3) + n * .15, F = punkt(2), zx = W * (hochkant.matches ? .46 : .63), zy = H * (hochkant.matches ? .61 : .48), px = l + F[0] * w, py = t + F[1] * h;
    w *= z; h *= z; l = px + (zx - px) * f - F[0] * w; t = py + (zy - py) * f - F[1] * h;
    if (f) { l = Math.max(W - w, l); if (!hochkant.matches) { l = Math.min(l, W * .07); t = Math.min(0, Math.max(H - h, t)); } }
    lage = [l, t, w, h];
  }
  x.globalAlpha = Math.min(1, alpha);
  if (t > 0) x.drawImage(b, 0, 0, b.naturalWidth, 4, l, 0, w, t + 1);
  // Ränder mit gespiegeltem Bild füllen
  if (t + h < H && kamera) x.drawImage(b, 0, b.naturalHeight * .94, b.naturalWidth, b.naturalHeight * .06, l, t + h - 1, w, H - t - h + 1);
  else if (t + h < H) { x.save(); x.translate(0, 2 * (t + h) - 1); x.scale(1, -1); x.beginPath(); x.rect(l, t + h * .7, w, h * .3); x.clip(); x.drawImage(b, l, t, w, h); x.restore(); }
  if (l > 0) { x.save(); x.translate(2 * l + 1, 0); x.scale(-1, 1); x.drawImage(b, l, t, w, h); x.restore(); }
  x.drawImage(b, l, t, w, h); return true;
}
let lage = [0, 0, 1, 1];
const punkt = k => { const i = Math.floor(a), A = PUNKT[i], B = PUNKT[Math.min(12, i + 1)] ?? A; return [0, 1].map(n => A[k + n] + (B[k + n] - A[k + n]) * (a - i)); };
const paar = (art, w) => { const i = Math.floor(w); return [art + nr(i), art + nr(Math.min(12, Math.ceil(w)))]; };
function drehbar(w) { // sind die Bilder für diesen Winkel da?
  if (Math.abs(w - MITTE) < .04) return true;
  return [...new Set([Math.floor(ist), Math.ceil(ist)])].every(s => paar(SCHRITT[s % 5][0], w).every(n => bilder[n]?.da));
}
function gedreht(art, alpha) {
  // scharfes Einzelbild in der Mitte, sonst die nächsten beiden Winkel
  if (Math.abs(a - MITTE) < .04) return mal(bilder['gross_' + art], alpha, true);
  const f = weich(klemm((a - Math.floor(a) - .15) / .7)), [A, B] = paar(art, a);
  mal(bilder[A], alpha, true); mal(bilder[B], alpha * f, true);
}
function drehbilder(s) { for (let k = 1; k < 13; k++) { const i = MITTE + (k % 2 ? 1 : -1) * Math.ceil(k / 2); if (!s || i >= VON && i <= BIS) lade(SCHRITT[s][0] + nr(i)); } }
function zeige(s) { // Text und Leiste unter dem Haus
  stationen.forEach((l, i) => { l.classList.toggle('an', i === s); l.classList.toggle('war', i < s); if (i === s) l.firstElementChild.setAttribute('aria-current', 'step'); else l.firstElementChild.removeAttribute('aria-current'); });
  $('wegtext').innerHTML = `<b>${SCHRITT[s][1]}</b>${SCHRITT[s][2]}`;
}
function geh(s) { // jeder Schritt beginnt mit dem schönsten Blick
  warte = 0; if (s === schritt) return; if (schritt === 0 || s === 1) blitz = 0;
  schritt = s; zeige(s); neu = true; if (hochkant.matches) return;
  ziel = MITTE; griff = null; if (gedrehtWorden) drehbilder(s);
}
let gedrehtWorden = false, szene = ''; zeige(0);

// Handy: Der Film enthält alle fünf Schritte zu je DAUER Sekunden. Darf er nicht von selbst laufen (Stromsparmodus), wechseln stattdessen Einzelbilder.
const DAUER = 4.4; let einzeln = false, uhr = 0, sichtbar = true;
const standbild = () => { film.poster = schritt ? `bilder/gross_${SCHRITT[schritt][0]}.webp` : 'bilder/weg.webp'; };
function filmlauf() {
  clearInterval(uhr);
  if (!hochkant.matches || !spielt || !sichtbar || document.hidden || document.documentElement.dataset.seite) { film.pause(); return; }
  if (!film.getAttribute('src')) film.src = 'bilder/weg.mp4';
  film.play().then(() => { einzeln = false; }, e => { if (e.name !== 'NotAllowedError' && e.name !== 'NotSupportedError') return; einzeln = true; clearInterval(uhr); uhr = setInterval(() => { geh((schritt + 1) % 5); standbild(); }, DAUER * 1000); });
}
film.addEventListener('timeupdate', () => { if (hochkant.matches && !einzeln && !film.seeking) { const s = Math.floor(film.currentTime / DAUER + .09) % 5; if (s !== schritt) geh(s); } });
new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; filmlauf(); }).observe(film.parentNode);
document.addEventListener('visibilitychange', filmlauf); addEventListener('hashchange', () => setTimeout(filmlauf));
start.addEventListener('touchend', () => { if (einzeln) filmlauf(); }, { passive: true }); // nach einer Berührung darf der Film meist doch laufen
const knopf = () => { halt.setAttribute('aria-pressed', !spielt); halt.setAttribute('aria-label', spielt ? 'Animation anhalten' : 'Animation abspielen'); };
halt.addEventListener('click', () => { spielt = !spielt; warte = 0; knopf(); filmlauf(); }); knopf();
function bild(ms) {
  requestAnimationFrame(bild);
  if (document.documentElement.dataset.seite) { letzte = 0; neu = true; return; }
  const s = start.getBoundingClientRect(), n = neubau.getBoundingClientRect(), oben = !hochkant.matches && s.bottom > 72, unten = n.top < H + 72 && n.bottom > 72;
  if (!bauGeladen && n.top < H * 2.5) { bauGeladen = true; for (let i = 0; i < BAU; i++) lade('mfh' + nr(i)); lade('mfh_tag'); lade('mfh_abend'); }
  if (!unten) bauF = bauZiel = 0;
  else if (ruhig.matches) { if (!bauZiel) bauF = bauZiel = 1; }
  else if (!bauZiel && Math.min(n.bottom, H + 72) - Math.max(n.top, 72) > H * .45) bauZiel = 1; // von oben oder unten hingescrollt: von vorn aufbauen
  if (!oben && !unten) { letzte = 0; return; }
  const dt = letzte ? Math.min(60, ms - letzte) : 16; letzte = ms;
  if (oben) {
    const d = ziel - a; if (Math.abs(d) > .002) { const n = a + d * (ruhig.matches ? 1 : 1 - Math.exp(-dt / 110)); if (drehbar(n)) { a = n; neu = true; } } else if (a !== ziel) { a = ziel; neu = true; }
    const soll = !schritt && ist >= 4 ? 5 : schritt, e = soll - ist; if (e && bilder['gross_' + SCHRITT[schritt][0]]?.da) { const v = dt / 1000 * Math.max(.9, Math.abs(e) * 1.8); const vor = ist; ist = ruhig.matches || Math.abs(e) <= v ? soll : ist + Math.sign(e) * v; if (vor < 1 && ist >= 1 && schritt === 1 && !ruhig.matches) blitz = ms; if (ist >= 5) ist = 0; neu = true; }
    if (blitz) { if (ms - blitz > 1600) blitz = 0; neu = true; }
    if (spielt && !griff && s.bottom > H * .5) { warte += dt; const n = (schritt + 1) % 5; if (warte > 3800 && ist === schritt && bilder['gross_' + SCHRITT[n][0]]?.da) geh(n); } // Dauerschleife
  }
  if (unten && bauF !== bauZiel && bauDa()) { bauF = Math.min(bauZiel, bauF + dt / 8000); neu = true; }
  const jetzt = oben && !(unten && n.top < H * .5) ? 'haus' : 'bau'; if (jetzt !== szene) { szene = jetzt; neu = true; } // beim Scrollen nur neu malen, wenn sich etwas ändert
  if (!neu) return; neu = false;
  x.globalAlpha = 1; x.fillStyle = '#0d0657'; x.fillRect(0, 0, W, H);
  if (jetzt === 'haus') {
    const i = Math.floor(ist), f = weich(ist - i); gedreht(SCHRITT[i][0], 1); if (f) gedreht(SCHRITT[(i + 1) % 5][0], f);
    if (blitz) for (const v of [0, 850]) { // zwei Blitze der Kamera
      const z = ms - blitz - v; if (z < 0 || z > 500) continue; const k = Math.exp(-z / 110), F = punkt(0), bx = lage[0] + F[0] * lage[2], by = lage[1] + F[1] * lage[3], R = lage[2] * .16, g = x.createRadialGradient(bx, by, 0, bx, by, R);
      g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(.12, `rgba(255,250,235,${k * .75})`); g.addColorStop(1, 'rgba(255,245,220,0)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(bx - R, by - R, 2 * R, 2 * R); x.fillStyle = `rgba(255,255,255,${k * .16})`; x.fillRect(0, 0, W, H);
    }
  }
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
start.addEventListener('pointerdown', e => { if (!hochkant.matches && !e.target.closest('a,.zeit')) { gedrehtWorden = true; drehbilder(schritt); griff = { x: e.clientX, z: ziel }; start.setPointerCapture(e.pointerId); } });
start.addEventListener('pointermove', e => { if (griff) ziel = klemm(griff.z - (e.clientX - griff.x) * 12 / Math.min(700, W * .9), schritt ? VON : 0, schritt ? BIS : 12); });
for (const n of ['pointerup', 'pointercancel']) start.addEventListener(n, () => { if (griff) warte = 0; griff = null; ziel = Math.round(ziel); });
stationen.forEach((l, i) => l.firstElementChild.addEventListener('click', () => { geh(i); if (!hochkant.matches) return; if (einzeln || !spielt) standbild(); if (film.getAttribute('src')) film.currentTime = i * DAUER + .1; }));
phasen.forEach((l, j) => l.firstElementChild.addEventListener('click', () => { bauZiel = [.16, .42, .63, 1][j]; if (ruhig.matches) bauF = bauZiel; else if (bauZiel <= bauF) bauF = 0; neu = true; }));
requestAnimationFrame(bild);
let offen = false;
function anfang() { // am Computer die großen Einzelbilder laden, auf dem Handy den Film
  if (hochkant.matches) { document.documentElement.classList.add('d3'); filmlauf(); return; }
  film.pause(); if (offen) return; offen = true;
  lade('gross_tag').p.then(async () => {
    if (!bilder.gross_tag.da) return; document.documentElement.classList.add('d3');
    for (const [art] of SCHRITT) await lade('gross_' + art).p;
    if (!navigator.connection?.saveData) drehbilder(0);
  });
}
hochkant.addEventListener('change', () => { ist = schritt; neu = true; anfang(); }); anfang();
}
