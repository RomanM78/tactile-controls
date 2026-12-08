// ---------------------------------------------------------------------------
// Tactile Controls – core: shared renderer, scheduler, scene helpers, font
// ---------------------------------------------------------------------------
const T = THREE;
if (T.ColorManagement && "legacyMode" in T.ColorManagement) T.ColorManagement.legacyMode = false;
const FONT = '"Tactile Oswald","Oswald","Roboto Condensed","Arial Narrow",sans-serif';
const AMB = 0xff6a12, BLUE = 0x8fb8ff;
const clamp = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Oswald (SIL OFL 1.1) is bundled, so no request to an external font service is made.
let fontReady = null;
function loadFont() {
  if (fontReady) return fontReady;
  try {
    const bin = atob(OSWALD_WOFF2), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const ff = new FontFace("Tactile Oswald", buf.buffer, { weight: "500" });
    fontReady = ff.load().then(f => { document.fonts.add(f); }).catch(() => {});
  } catch (e) { fontReady = Promise.resolve(); }
  return fontReady;
}

// One WebGL renderer for all cards; every control draws into its own 2D canvas.
let R = null;
function renderer() {
  if (R) return R;
  const r = new T.WebGLRenderer({ antialias: true, alpha: false });
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setPixelRatio(1);
  R = { r, size: new T.Vector2(), env: {} };
  return R;
}
// Soft studio light box used for reflections (two variants)
function envFor(kind) {
  const g = renderer(); if (g.env[kind]) return g.env[kind];
  const pm = new T.PMREMGenerator(g.r), es = new T.Scene();
  es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x7c7f86, side: T.BackSide })));
  const card = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  card(9, 3.5, -1, 10, 3, 5); card(2.5, 7, -10, 4, 4, 2.4);
  if (kind === "gel") { card(2.5, 6, 10, 3, -3, 1.6); card(12, 1.6, 0, 2.5, 10, 1.6); card(40, .9, 0, 6.5, -7.5, 1.3); } else card(40, .7, 0, 7, -7.5, 1.2);
  g.env[kind] = pm.fromScene(es, .02).texture; pm.dispose();
  return g.env[kind];
}

// Scheduler: only controls that move are rendered
const active = new Set(); let raf = 0, last = 0;
function kick(ctl) { active.add(ctl); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function loop(t) {
  raf = 0; const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; const now = performance.now() / 1000;
  for (const c of [...active]) {
    if (!c.host.isConnected) { active.delete(c); continue; }
    let busy = false; try { busy = c.update(dt, now); c.draw(); } catch (e) { console.error("[tactile-controls]", e); active.delete(c); continue; }
    if (!busy) active.delete(c);
  }
  if (active.size) raf = requestAnimationFrame(loop);
}

const capsule = (p, x0, x1, r, cy) => { cy = cy || 0; p.moveTo(x0, cy - r); p.lineTo(x1, cy - r); p.absarc(x1, cy, r, -Math.PI / 2, Math.PI / 2, false); p.lineTo(x0, cy + r); p.absarc(x0, cy, r, Math.PI / 2, 1.5 * Math.PI, false); return p; };
const circ = (p, r, cx, cy) => { p.absarc(cx || 0, cy || 0, r, 0, Math.PI * 2, false); return p; };
const rrect = (p, x0, y0, x1, y1, r) => { p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); p.lineTo(x1, y1 - r); p.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2); p.lineTo(x0 + r, y1); p.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); p.lineTo(x0, y0 + r); p.absarc(x0 + r, y0 + r, r, Math.PI, 1.5 * Math.PI); return p; };

function canvasTex(w, h, srgb) { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new T.CanvasTexture(c); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = renderer().r.capabilities.getMaxAnisotropy(); return { c, g: c.getContext("2d"), t }; }
let grainTex = null;
function grain() { if (grainTex) return grainTex; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), im = g.createImageData(256, 256); let sd = 7; for (let i = 0; i < im.data.length; i += 4) { sd = (sd * 16807) % 2147483647; const v = 118 + (sd / 2147483647) * 20; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); grainTex = new T.CanvasTexture(c); grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping; grainTex.repeat.set(8, 8); return grainTex; }

/**
 * Base stage: a slab with milled holes, lights, camera and pointer helpers.
 * kind: "machined" | "gel"
 */
function Stage(host, kind, holes, opt) {
  const cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"; host.appendChild(cv);
  const sc = new T.Scene(); sc.environment = envFor(kind);
  const cam = new T.PerspectiveCamera(26, 1, .1, 100);
  const D = opt.depth || .5, BV = kind === "gel" ? .06 : .05, FY = -(D + 2 * BV);
  const slabM = kind === "gel"
    ? new T.MeshPhysicalMaterial({ color: 0xe2e2e6, roughness: .5, envMapIntensity: .9, clearcoat: 1, clearcoatRoughness: .04 })
    : new T.MeshPhysicalMaterial({ color: 0x2b2c31, roughness: .55, envMapIntensity: .8, bumpMap: grain(), bumpScale: .0015, clearcoat: 1, clearcoatRoughness: .05 });
  const floorM = new T.MeshStandardMaterial({ color: kind === "gel" ? 0xc9c9cd : 0x111214, roughness: kind === "gel" ? .85 : .8, envMapIntensity: .45 });
  const sh = new T.Shape(); sh.moveTo(-14, -9); sh.lineTo(14, -9); sh.lineTo(14, 9); sh.lineTo(-14, 9); sh.lineTo(-14, -9);
  holes.forEach(h => sh.holes.push(h(new T.Path())));
  const ext = s => { const g = new T.ExtrudeGeometry(s, { depth: D, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: kind === "gel" ? 8 : 6, curveSegments: 96 }); g.rotateX(-Math.PI / 2); g.translate(0, -(D + BV), 0); return g; };
  const slab = new T.Mesh(ext(sh), slabM); slab.receiveShadow = slab.castShadow = true; sc.add(slab); sc.background = slabM.color;
  (opt.islands || []).forEach(isl => { const m = new T.Mesh(ext(isl(new T.Shape())), slabM); m.receiveShadow = m.castShadow = true; sc.add(m); });
  const seams = [];
  const polM = new T.MeshPhysicalMaterial({ color: 0x9a9da4, metalness: 1, roughness: .16, envMapIntensity: 1.3 });
  holes.forEach(h => {
    const fl = new T.Mesh(new T.ShapeGeometry(h(new T.Shape()), 64), floorM); fl.rotation.x = -Math.PI / 2; fl.position.y = FY + .002; fl.receiveShadow = true; sc.add(fl);
    if (kind === "machined") {
      const pts = h(new T.Path()).getPoints(96);
      sc.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p.x, -.012, -p.y)), true), 400, .02, 8, true), polM));
      const sm = new T.MeshBasicMaterial({ color: AMB, toneMapped: false, transparent: true, opacity: 0 });
      const c2 = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p.x * .985, FY + .03, -p.y * .97)), true);
      sc.add(new T.Mesh(new T.TubeGeometry(c2, 400, .024, 8, true), sm)); seams.push(sm);
    }
  });
  const hemi = new T.HemisphereLight(0xffffff, kind === "gel" ? 0xb4b5bb : 0xa0a4ad, kind === "gel" ? .46 : .25); sc.add(hemi);
  const sun = new T.DirectionalLight(kind === "gel" ? 0xfff8f4 : 0xffffff, kind === "gel" ? 1.35 : .9);
  if (kind === "gel") sun.position.set(-2.6, 5.5, -5.2); else sun.position.set(7.5, 5.4, -1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 25 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -6e-4; sc.add(sun);
  let key = null;
  if (kind === "gel") { key = new T.SpotLight(0xffffff, .75, 30, Math.PI / 5, 1, 1.2); key.position.set(-4, 9, 3); key.target.position.set(-.5, 0, .3); sc.add(key, key.target); }

  const S = { host, kind, sc, cam, cv, ctx: cv.getContext("2d"), FY, slabM, floorM, seams, hemi, sun, exp: 1, w: 0, h: 0, engrM: [], update: () => false };
  S.draw = () => {
    if (!S.w) return; const g = renderer(), r = g.r; r.getSize(g.size);
    if (g.size.x !== S.cv.width || g.size.y !== S.cv.height) r.setSize(S.cv.width, S.cv.height, false);
    r.toneMappingExposure = S.exp; r.render(sc, cam); S.ctx.clearRect(0, 0, S.cv.width, S.cv.height); S.ctx.drawImage(r.domElement, 0, 0);
  };
  S.kick = () => kick(S);
  S.fit = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const pr = Math.min(window.devicePixelRatio || 1, 2);
    S.w = w; S.h = h; cv.width = Math.round(w * pr); cv.height = Math.round(h * pr); cam.aspect = w / h;
    const s = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), d = Math.max(opt.fitH / s, opt.fitW / (s * cam.aspect)), el = T.MathUtils.degToRad(opt.el || 46);
    cam.position.set(opt.cx || 0, Math.sin(el) * d, Math.cos(el) * d); cam.lookAt(opt.cx || 0, opt.ly || 0, opt.lz == null ? .1 : opt.lz); cam.updateProjectionMatrix(); S.kick();
  };
  // Gel: plate brightness follows the level (0..1)
  const P0 = new T.Color(0x404146), P1 = new T.Color(0xe2e2e6), F0 = new T.Color(0x2f3034), F1 = new T.Color(0xc9c9cd); let lvl = -1;
  S.level = v => { if (kind !== "gel" || Math.abs(v - lvl) < .002) return; lvl = v; const t = Math.pow(v, .8); slabM.color.copy(P0).lerp(P1, t); floorM.color.copy(F0).lerp(F1, t); hemi.intensity = lerp(.1, .46, t); sun.intensity = lerp(.24, 1.35, t); if (key) key.intensity = lerp(.08, .75, t); S.exp = lerp(.8, 1, t); S.engrM.forEach(m => m.color.setScalar(Math.min(1, floorM.color.r / F1.r))); };
  // Machined: day/night
  S.theme = day => { if (kind !== "machined") return; slabM.color.set(day ? 0xd6d8dc : 0x2b2c31); floorM.color.set(day ? 0x3a3c42 : 0x111214); hemi.intensity = day ? .5 : .25; sun.intensity = day ? 1.15 : .9; sc.background = slabM.color; S.day = day; };
  const ray = new T.Raycaster(), ndc = new T.Vector2(), pl = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  S.hit = (e, y) => { const b = cv.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(ndc, cam); pl.constant = -(y || 0); return ray.ray.intersectPlane(pl, hit) ? hit.clone() : null; };
  // Engraved text plane (gray with light edge)
  S.engrave = (w, h, pos) => {
    const t = canvasTex(1024, Math.round(1024 * h / w)); const m = new T.MeshStandardMaterial({ map: t.t, transparent: true, depthWrite: false, roughness: .9, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2 }); S.engrM.push(m);
    const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.rotation.x = -Math.PI / 2; p.position.copy(pos); p.receiveShadow = true; sc.add(p);
    const E = { p, write(lines) { this.last = lines; const g = t.g, c = t.c; g.clearRect(0, 0, c.width, c.height); g.save(); g.translate(c.width / 2, 0); g.scale(.82, 1); g.textAlign = "center"; g.textBaseline = "alphabetic";
      for (const [txt, size, y] of lines) { g.font = "500 " + size + "px " + FONT; g.shadowColor = "rgba(0,0,0,0)"; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText(txt, 0, y + size * .025); g.shadowColor = "rgba(60,62,70,.35)"; g.shadowBlur = size * .03; g.fillStyle = "rgba(112,114,122,.92)"; g.fillText(txt, 0, y); g.shadowBlur = 0; }
      g.restore(); t.t.needsUpdate = true; } };
    (S.texts = S.texts || []).push(E); return E;
  };
  S.caustic = () => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.45, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xff7a26, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = FY + .006; sc.add(m); return m; };
  S.ro = new ResizeObserver(() => S.fit()); S.ro.observe(host);
  S.destroy = () => { S.ro.disconnect(); active.delete(S); sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } }); cv.remove(); };
  loadFont().then(() => { (S.texts || []).forEach(e => e.last && e.write(e.last)); if (S.redraw) S.redraw(); S.kick(); });
  return S;
}

// Pointer helper: tap vs drag
function pointer(el, h) {
  let p0 = null, moved = false;
  el.addEventListener("pointerdown", e => { if (e.button > 0) return; p0 = { x: e.clientX, y: e.clientY }; moved = false; try { el.setPointerCapture(e.pointerId); } catch (x) {} h.down && h.down(e); e.stopPropagation(); });
  el.addEventListener("pointermove", e => { if (!p0) return; if (!moved && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 6) { moved = true; h.start && h.start(e); } if (moved && h.move) h.move(e); });
  el.addEventListener("pointerup", e => { if (!p0) return; p0 = null; moved ? h.end && h.end(e) : h.tap && h.tap(e); });
  el.addEventListener("pointercancel", e => { if (!p0) return; p0 = null; h.cancel && h.cancel(e); });
  el.addEventListener("click", e => e.stopPropagation());
}
