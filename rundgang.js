// 360-Grad-Rundgang: zeigt Rundumbilder aus bilder/pano_*.webp mit Grundriss.
// Neues Objekt: vier Rundumbilder (Format 2:1) austauschen und unten Standorte anpassen (x, z in Metern, blick in Grad, 0 = zur Rückwand).
{
const ORTE = [
  { id: 'wohnen', name: 'Wohnen', x: -1.45, z: 1.45, h: 1.55, blick: 48, zu: ['essen', 'terrasse'] },
  { id: 'essen', name: 'Essen', x: 2.2, z: 1.75, h: 1.55, blick: -44, zu: ['wohnen', 'kueche'] },
  { id: 'kueche', name: 'Küche', x: 5.3, z: 1.15, h: 1.55, blick: -48, zu: ['essen'] },
  { id: 'terrasse', name: 'Terrasse', x: -.6, z: 5.35, h: 1.6, blick: 14, zu: ['wohnen'] }
];
const $ = i => document.getElementById(i), buehne = $('rundblick'), c = $('rundbild'), punkte = $('rundpunkte'), RAD = Math.PI / 180, klemm = (v, a, b) => Math.min(b, Math.max(a, v)), ruhig = matchMedia('(prefers-reduced-motion:reduce)');
const gl = c.getContext('webgl', { antialias: false, alpha: false });
const ort = id => ORTE.find(o => o.id === id);
let jetzt = ORTE[0], vorher = null, misch = 1, gier = jetzt.blick * RAD, neig = -4 * RAD, zGier = gier, zNeig = neig, weite = 86, zWeite = 86, W = 1, H = 1, neu = true, beruehrt = false, sichtbar = false, letzte = 0, griff = null;

// Grundriss aus den echten Maßen des 3D-Modells
const plan = $('grundriss');
plan.innerHTML = `<g fill="none" stroke="#0b0b10" stroke-width=".22"><path d="M-5-3H10V2.1M7-3V-.95M7-.0V2.1M7 2.1H10M3-3V-.55M3 2V2.85M-5-3V2.85"/></g><g fill="none" stroke="#1b0f9b" stroke-width=".1"><path d="M-5 2.75H3M3 2.05H7M-5-1.6V.4"/></g>
<path d="M-5.3 3.4H3.3V7H-5.3z" fill="#dcdaea"/><path d="M3.6 4.4H12.4V8.9H3.6z" fill="#dcdaea"/><path d="M4 4.8H12V8.5H4z" fill="#8f86e8"/>
<g fill="#cfcce6"><path d="M-4.4-.6h2.8v.95h-2.8zM-3.6.8h1.2v.65h-1.2zM-.3 0H1.9V1H-.3zM3.5-2.8H6.9v.65H3.5zM3.8-1H6.4V0H3.8z"/></g>
<g font-size=".78" font-weight="600" fill="#0b0b10" text-anchor="middle"><text x="-2.9" y="-1.35">Wohnen</text><text x=".9" y="-1.35">Essen</text><text x="5" y="-1.4">Küche</text><text x="8.5" y="-.2">Flur</text><text x="-3.2" y="6.4">Terrasse</text><text x="8" y="6.95">Pool</text></g>
<path id="kegel" fill="#1b0f9b" fill-opacity=".35"/>` + ORTE.map(o => `<circle data-o="${o.id}" cx="${o.x}" cy="${o.z}" r=".34"/>`).join('');
$('raeume').innerHTML = ORTE.map(o => `<button type="button" data-o="${o.id}">${o.name}</button>`).join('');

if (!gl) buehne.classList.add('ohne');
else {
const sh = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); return s; }, p = gl.createProgram();
gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'));
gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 t;uniform vec4 w;uniform float m,zo;vec4 l(sampler2D s,float z){vec3 d=normalize(vec3(v.x*t.x*z,v.y*t.y*z,1.));float y=d.y*w.w+d.z*w.z,q=d.z*w.w-d.y*w.z;d=vec3(d.x*w.y+q*w.x,y,q*w.y-d.x*w.x);return texture2D(s,vec2(fract(.5+atan(d.x,d.z)/6.2831853),.5-asin(clamp(d.y,-1.,1.))/3.1415927));}void main(){vec4 b=l(B,1.);gl_FragColor=m<1.?mix(l(A,zo),b,m):b;}'));
gl.linkProgram(p); gl.useProgram(p);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
const U = n => gl.getUniformLocation(p, n), u = { A: U('A'), B: U('B'), t: U('t'), w: U('w'), m: U('m'), zo: U('zo') }, grenze = gl.getParameter(gl.MAX_TEXTURE_SIZE);
const lade = o => o.p ??= new Promise((ok, nein) => { const i = new Image(); i.onload = () => {
  let q = i; if (i.naturalWidth > grenze) { q = document.createElement('canvas'); q.width = grenze; q.height = grenze / 2; q.getContext('2d').drawImage(i, 0, 0, q.width, q.height); }
  o.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, q);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); neu = true; ok();
}; i.onerror = () => { o.p = null; nein(); }; i.src = `bilder/pano_${o.id}.webp`; });

function marken() {
  $('raeume').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === jetzt.id));
  plan.querySelectorAll('circle').forEach(k => k.classList.toggle('an', k.dataset.o === jetzt.id));
  punkte.innerHTML = jetzt.zu.map(i => `<button type="button" data-o="${i}">${ort(i).name}</button>`).join('');
}
async function geh(id) {
  const o = ort(id); if (o === jetzt && o.t) return; beruehrt = true; buehne.classList.add('laedt');
  try { await lade(o); } catch { buehne.classList.remove('laedt'); $('rundtext').textContent = 'Das Bild konnte nicht geladen werden. Bitte tippen Sie noch einmal.'; return; }
  buehne.classList.remove('laedt'); $('rundtext').textContent = '';
  const dx = o.x - jetzt.x, dz = o.z - jetzt.z; vorher = jetzt; jetzt = o; misch = ruhig.matches ? 1 : 0;
  // Blick in Laufrichtung, danach sanft zum schönsten Blick des Raums
  gier = zGier = Math.atan2(dx, -dz); let d = o.blick * RAD - gier; d = Math.atan2(Math.sin(d), Math.cos(d)); zGier = gier + d; if (ruhig.matches) gier = zGier; zNeig = -4 * RAD; marken(); neu = true;
}
for (const q of [$('raeume'), punkte, plan]) q.addEventListener('click', e => { const t = e.target.closest('[data-o]'); if (t) geh(t.dataset.o); });

function zeichne(ms) {
  requestAnimationFrame(zeichne); if (!sichtbar || !jetzt.t) { letzte = 0; return; }
  const dt = letzte ? Math.min(60, ms - letzte) : 16; letzte = ms;
  if (!beruehrt && !ruhig.matches) { zGier += dt * .00006; neu = true; }
  const k = ruhig.matches ? 1 : 1 - Math.exp(-dt / (misch < 1 ? 420 : 90));
  if (Math.abs(zGier - gier) + Math.abs(zNeig - neig) + Math.abs(zWeite - weite) > .0004) { gier += (zGier - gier) * k; neig += (zNeig - neig) * k; weite += (zWeite - weite) * k; neu = true; }
  if (misch < 1) { misch = Math.min(1, misch + dt / 650); neu = true; }
  if (!neu) return; neu = false;
  const ty = Math.tan(weite * RAD / 2) / Math.max(1, W / H / 1.25), tx = ty * W / H;
  gl.viewport(0, 0, c.width, c.height); gl.uniform2f(u.t, tx, ty); gl.uniform4f(u.w, Math.sin(gier), Math.cos(gier), Math.sin(neig), Math.cos(neig)); const m = misch * misch * (3 - 2 * misch); gl.uniform1f(u.m, vorher?.t ? m : 1); gl.uniform1f(u.zo, 1 - .35 * m);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, jetzt.t); gl.uniform1i(u.B, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vorher?.t ?? jetzt.t); gl.uniform1i(u.A, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  for (const b of punkte.children) { // Punkte am Boden der Nachbarräume
    const o = ort(b.dataset.o), dx = o.x - jetzt.x, dz = -(o.z - jetzt.z), r = Math.hypot(dx, dz), f = Math.min(1, 3.2 / r), X = dx * f, Z = dz * f, Y = -.75, x1 = X * Math.cos(gier) - Z * Math.sin(gier), z1 = X * Math.sin(gier) + Z * Math.cos(gier), y2 = Y * Math.cos(neig) - z1 * Math.sin(neig), z2 = Y * Math.sin(neig) + z1 * Math.cos(neig), px = x1 / z2 / tx, py = y2 / z2 / ty, an = z2 > .2 && Math.abs(px) < (W < 600 ? .8 : .92) && Math.abs(py) < .95 && misch >= 1;
    b.style.visibility = an ? 'visible' : 'hidden'; if (an) b.style.transform = `translate(${(px + 1) / 2 * W}px,${(1 - py) / 2 * H}px) translate(-50%,-50%)`;
  }
  const hw = Math.atan(tx), L = 3.4, q = s => `${(jetzt.x + Math.sin(gier + s * hw) * L).toFixed(2)} ${(jetzt.z - Math.cos(gier + s * hw) * L).toFixed(2)}`; $('kegel').setAttribute('d', `M${jetzt.x} ${jetzt.z}L${q(-1)}A${L} ${L} 0 0 1 ${q(1)}z`);
}
new ResizeObserver(() => { const d = Math.min(devicePixelRatio || 1, 1.5); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); neu = true; }).observe(c);
c.addEventListener('pointerdown', e => { griff = { x: e.clientX, y: e.clientY, g: zGier, n: zNeig }; beruehrt = true; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointermove', e => { if (!griff) return; const s = 2 * Math.atan(Math.tan(weite * RAD / 2)) / Math.max(H, 420); zGier = griff.g - (e.clientX - griff.x) * s; zNeig = klemm(griff.n + (e.clientY - griff.y) * s, -1.2, 1.1); });
for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => griff = null);
buehne.addEventListener('keydown', e => { const t = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; if (t && e.target === c) { e.preventDefault(); beruehrt = true; zGier += t[0]; zNeig = klemm(zNeig + t[1], -1.2, 1.1); } });
$('naeher').onclick = () => { zWeite = klemm(zWeite - 16, 42, 102); }; $('weiter').onclick = () => { zWeite = klemm(zWeite + 16, 42, 102); };
const voll = $('vollbild'); if (!document.fullscreenEnabled) voll.hidden = true;
voll.onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await buehne.requestFullscreen(); } catch { voll.hidden = true; } };
document.addEventListener('fullscreenchange', () => voll.textContent = document.fullscreenElement ? 'Schließen' : 'Vollbild');
new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar && !ORTE[0].p) lade(ORTE[0]).then(async () => { buehne.classList.add('da'); for (const o of ORTE) await lade(o).catch(() => {}); }, () => { }); }, { rootMargin: '500px' }).observe(buehne);
marken(); requestAnimationFrame(zeichne);
}
}
