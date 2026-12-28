// Drehbares Raumbild auf der Startseite ("Sie möchten verkaufen?"): schwenkt langsam von selbst, mit Finger, Maus oder Pfeiltasten bewegen.
// Nutzt dasselbe Rundumbild wie der Rundgang (bilder/pano_wohnen.webp). Ohne WebGL bleibt das normale Foto stehen.
{
const kasten = document.getElementById('drehbild'), c = kasten.querySelector('canvas'), RAD = Math.PI / 180, MITTE = 62 * RAD, SCHWENK = 26 * RAD, ruhig = matchMedia('(prefers-reduced-motion:reduce)');
let gl = null, u, W = 1, H = 1, gier = MITTE, zGier = MITTE, neig = -6 * RAD, zNeig = neig, zeit = 0, letzte = 0, bild = 0, frei = false, sichtbar = false, bereit = false, geladen = false, neu = true, griff = null;

function start(img) {
  gl = c.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return false;
  const p = gl.createProgram(), sh = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); gl.attachShader(p, s); };
  sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}');
  sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;uniform sampler2D B;uniform vec2 t;uniform vec4 w;void main(){vec3 d=normalize(vec3(v*t,1.));float y=d.y*w.w+d.z*w.z,q=d.z*w.w-d.y*w.z;d=vec3(d.x*w.y+q*w.x,y,q*w.y-d.x*w.x);gl_FragColor=texture2D(B,vec2(fract(.5+atan(d.x,d.z)/6.2831853),.5-asin(clamp(d.y,-1.,1.))/3.1415927));}');
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false; gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  u = { t: gl.getUniformLocation(p, 't'), w: gl.getUniformLocation(p, 'w') };
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let q = img;
  if (img.naturalWidth > max) { q = document.createElement('canvas'); q.width = max; q.height = max / 2; q.getContext('2d').drawImage(img, 0, 0, q.width, q.height); }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, q);
  for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  return true;
}
const hoch = () => Math.tan(37 * RAD) / Math.max(1, W / H / 1.25);
function lauf() { if (!bild && sichtbar && bereit) { letzte = 0; bild = requestAnimationFrame(zeichne); } }
function zeichne(ms) {
  bild = 0; if (!sichtbar) return;
  const dt = letzte ? Math.min(60, ms - letzte) : 16; letzte = ms;
  if (!frei && !ruhig.matches) { zeit += dt; zGier = MITTE + SCHWENK * Math.sin(zeit / 6500); neu = true; }
  const k = ruhig.matches ? 1 : 1 - Math.exp(-dt / 90);
  if (Math.abs(zGier - gier) + Math.abs(zNeig - neig) > .0003) { gier += (zGier - gier) * k; neig += (zNeig - neig) * k; neu = true; }
  if (neu) { neu = false; const ty = hoch(); gl.viewport(0, 0, c.width, c.height); gl.uniform2f(u.t, ty * W / H, ty); gl.uniform4f(u.w, Math.sin(gier), Math.cos(gier), Math.sin(neig), Math.cos(neig)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  bild = requestAnimationFrame(zeichne);
}
const nimm = () => { if (!frei) { frei = true; zGier = gier; zNeig = neig; } kasten.classList.add('bewegt'); }, neige = v => Math.min(.7, Math.max(-.8, v));
new ResizeObserver(() => { const d = Math.min(devicePixelRatio || 1, 1.5); W = c.clientWidth || 1; H = c.clientHeight || 1; c.width = Math.round(W * d); c.height = Math.round(H * d); neu = true; }).observe(c);
c.addEventListener('pointerdown', e => { if (!bereit || e.button) return; nimm(); griff = { x: e.clientX, y: e.clientY, g: zGier, n: zNeig }; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointermove', e => { if (!griff) return; const s = 2 * hoch() / H; zGier = griff.g - (e.clientX - griff.x) * s; zNeig = neige(griff.n + (e.clientY - griff.y) * s); });
for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => griff = null);
c.addEventListener('keydown', e => { const t = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; if (!t || !bereit) return; e.preventDefault(); nimm(); zGier += t[0]; zNeig = neige(zNeig + t[1]); });
c.addEventListener('webglcontextlost', () => { bereit = sichtbar = false; kasten.classList.remove('da'); });
new IntersectionObserver(([e]) => {
  sichtbar = e.isIntersecting; lauf();
  if (sichtbar && !geladen) { geladen = true; const i = new Image(); i.onload = () => { bereit = start(i); if (bereit) { kasten.classList.add('da'); lauf(); } }; i.onerror = () => geladen = false; i.src = 'bilder/pano_wohnen.webp'; }
}, { rootMargin: '300px' }).observe(kasten);
}
