// ---------------------------------------------------------------------------
// Gel style: light clay slab, translucent gel that glows from white to orange
// ---------------------------------------------------------------------------
const GRAD = [[0, "#f1f0ee"], [.3, "#f3ece4"], [.5, "#f3b679"], [.66, "#e9791f"], [.84, "#d24a06"], [1, "#f04e0a"]].map(([t, c]) => [t, new T.Color(c)]);
const gradAt = (u, out) => { for (let i = 1; i < GRAD.length; i++) if (u <= GRAD[i][0]) return out.copy(GRAD[i - 1][1]).lerp(GRAD[i][1], (u - GRAD[i - 1][0]) / (GRAD[i][0] - GRAD[i - 1][0])); return out.copy(GRAD[GRAD.length - 1][1]); };
let emis = null;
const emisTex = () => { if (emis) return emis; const c = document.createElement("canvas"); c.width = 256; c.height = 4; const g = c.getContext("2d"), f = g.createLinearGradient(0, 0, 256, 0); [[0, "#000"], [.45, "#0d0300"], [.7, "#6a2200"], [.9, "#c84200"], [1, "#ff6a10"]].forEach(([t, cc]) => f.addColorStop(t, cc)); g.fillStyle = f; g.fillRect(0, 0, 256, 4); emis = new T.CanvasTexture(c); emis.encoding = T.sRGBEncoding; return emis; };
const gelM = o => new T.MeshPhysicalMaterial(Object.assign({ roughness: .2, transmission: .78, thickness: .3, ior: 1.38, attenuationColor: new T.Color("#ff8a3a"), attenuationDistance: .9, clearcoat: 1, clearcoatRoughness: .12, sheen: .6, sheenColor: new T.Color("#ffe0c4"), sheenRoughness: .5, envMapIntensity: 1.6 }, o));
const OFFC = new T.Color("#f1f0ee"), ONC = new T.Color("#f0560c"), ATT = new T.Color("#ff8a3a");

// Soft tube with rounded ends; centre line is set every frame
function Tube(S, N, M, mat) {
  const pos = new Float32Array(N * M * 3), col = new Float32Array(N * M * 3), uv = new Float32Array(N * M * 2), idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = (i + 1) * M + j, d = (i + 1) * M + (j + 1) % M; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.frustumCulled = false; S.sc.add(mesh);
  const sx = new Float32Array(M), sy = new Float32Array(M); for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = 2 / 4.2; sx[j] = Math.sign(c) * Math.pow(Math.abs(c), n); sy[j] = Math.sign(s) * Math.pow(Math.abs(s), n); }
  const tmp = new T.Color();
  return { mesh, colorBy(fn) { for (let i = 0; i < N; i++) { const u = i / (N - 1); fn(u, tmp); for (let j = 0; j < M; j++) { const k = (i * M + j) * 3; col[k] = tmp.r; col[k + 1] = tmp.g; col[k + 2] = tmp.b; uv[(i * M + j) * 2] = u; uv[(i * M + j) * 2 + 1] = j / M; } } g.attributes.color.needsUpdate = true; g.attributes.uv.needsUpdate = true; },
    set(cx, cy, cz, nx, nz, W, H, bulge) { let L = 0; const ds = [0]; for (let i = 1; i < N; i++) { L += Math.hypot(cx[i] - cx[i - 1], cy[i] - cy[i - 1], cz[i] - cz[i - 1]); ds.push(L); } const cap = Math.min(W / 2, L / 2); let b = 0;
      for (let i = 0; i < N; i++) { const l = Math.min(ds[i], L - ds[i]), f = l >= cap ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(1 - l / cap, 2))), k = bulge ? bulge(i / (N - 1)) : 1, w = W / 2 * f * k, h = H / 2 * Math.pow(f, .6) * k;
        for (let j = 0; j < M; j++) { pos[b++] = cx[i] + nx[i] * sx[j] * w; pos[b++] = cy[i] + sy[j] * h; pos[b++] = cz[i] + nz[i] * sx[j] * w; } }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); } };
}

// Gel ring in a round groove (thermostat, volume)
function GelDial(host, C, cb) {
  const R1 = 1.45, R2 = 2.15, RC = (R1 + R2) / 2;
  const S = Stage(host, "gel", [p => circ(p, R2)], { depth: .42, fitH: 2.5, fitW: 2.9, el: 46, ly: 0, lz: .15, islands: [p => circ(p, R1)] });
  const mat = gelM({ vertexColors: true, emissive: 0xffffff, emissiveMap: emisTex(), emissiveIntensity: 1 });
  const N = 160, M = 28, tube = Tube(S, N, M, mat); tube.colorBy(gradAt);
  const cx = new Float32Array(N), cy = new Float32Array(N), cz = new Float32Array(N), nx = new Float32Array(N), nz = new Float32Array(N);
  let LO = C.lo, HI = C.hi; const A0 = T.MathUtils.degToRad(225), SW = T.MathUtils.degToRad(270);
  const lights = [0, 1].map(() => { const l = new T.PointLight(0xff6a12, 0, 2.4, 2); S.sc.add(l); return l; }); const caus = S.caustic();
  const txt = S.engrave(2.4, 1.6, new T.Vector3(0, .004, .05));
  const tk = canvasTex(1024, 1024), tkM = new T.MeshStandardMaterial({ map: tk.t, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }); S.engrM.push(tkM);
  const tkP = new T.Mesh(new T.PlaneGeometry(6, 6), tkM); tkP.rotation.x = -Math.PI / 2; tkP.position.y = .004; S.sc.add(tkP);
  const tick = C.tick || ((HI - LO) > 40 ? 5 : 1), big = C.big || ((HI - LO) > 40 ? 25 : 3);
  const drawTicks = () => { const g = tk.g, u = 1024 / 6, m = 512; g.clearRect(0, 0, 1024, 1024); g.lineCap = "round"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "500 34px " + FONT; const first = Math.ceil(LO / tick) * tick;
    for (let v = first; v <= HI + 1e-6; v += tick) { const a = A0 - (v - LO) / (HI - LO) * SW, bg = Math.abs(v / big - Math.round(v / big)) < 1e-6, r0 = (R2 + .14) * u, r1 = (R2 + (bg ? .3 : .22)) * u, ca = Math.cos(a), sa = Math.sin(a);
      g.lineWidth = bg ? 5 : 3; g.strokeStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.moveTo(m + ca * r0, m - sa * r0 + 2); g.lineTo(m + ca * r1, m - sa * r1 + 2); g.stroke(); g.strokeStyle = "rgba(112,114,122,.8)"; g.beginPath(); g.moveTo(m + ca * r0, m - sa * r0); g.lineTo(m + ca * r1, m - sa * r1); g.stroke();
      if (bg) { const rt = (R2 + .48) * u; g.fillStyle = "rgba(255,255,255,.7)"; g.fillText(Math.round(v), m + ca * rt, m - sa * rt + 2); g.fillStyle = "rgba(112,114,122,.9)"; g.fillText(Math.round(v), m + ca * rt, m - sa * rt); } }
    tk.t.needsUpdate = true; };
  drawTicks();
  const st = { on: true, value: (LO + HI) / 2, active: false };
  let val = .5, vel = 0, slosh = 0, sloshV = 0, drag = false, hold = 0, shown = "";
  const frac = () => st.on ? clamp((st.value - LO) / (HI - LO)) : 0;
  S.redraw = () => { drawTicks(); shown = ""; S.kick(); };
  S.update = (dt, now) => {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, tg = frac();
    for (let i = 0; i < n; i++) { const a = 120 * (tg - val) - 14 * vel; vel += a * h; val += vel * h; sloshV += (-90 * slosh - 5 * sloshV - a * .006) * h; slosh += sloshV * h; }
    const fr = Math.max(.045, val), y0 = S.FY + .204;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), a = A0 - u * fr * SW; cx[i] = Math.cos(a) * RC; cz[i] = -Math.sin(a) * RC; cy[i] = y0; nx[i] = Math.cos(a); nz[i] = -Math.sin(a); }
    tube.set(cx, cy, cz, nx, nz, .56, .36, u => 1 + slosh * Math.sin(u * Math.PI * 3 - now * 9) * Math.sin(u * Math.PI));
    const tip = A0 - fr * SW, lv = clamp(val * 1.4) * (st.active || !C.heat ? 1 : .6);
    lights[0].position.set(Math.cos(tip) * RC, y0 + .05, -Math.sin(tip) * RC); lights[0].intensity = 3 * lv; const mid = A0 - fr * SW * .75; lights[1].position.set(Math.cos(mid) * RC, y0, -Math.sin(mid) * RC); lights[1].intensity = 2 * lv;
    caus.position.x = Math.cos(tip + .25) * RC; caus.position.z = -Math.sin(tip + .25) * RC; caus.scale.set(1.2, 1.2, 1); caus.material.opacity = .32 * lv;
    mat.emissiveIntensity = st.on ? 1 : .2; S.level(st.on ? .35 + .65 * val : .05);
    const k = [st.value, st.on, st.active].join(); if (k !== shown) { shown = k; txt.write(st.on ? [[C.fmt(st.value), 300, 330], [C.sub(st), 90, 470]] : [[C.offText || "AUS", 230, 330]]); }
    return drag || Math.abs(tg - val) + Math.abs(vel) + Math.abs(slosh) + Math.abs(sloshV) > 1e-4;
  };
  const uAt = e => { const hh = S.hit(e, S.FY + .2); if (!hh) return null; const a = Math.atan2(-hh.z, hh.x); let u = (A0 - a) / SW; while (u < -.2) u += 2 * Math.PI / SW; while (u > 1.2) u -= 2 * Math.PI / SW; return { u, r: Math.hypot(hh.x, hh.z) }; };
  const snap = u => Math.max(LO, Math.min(HI, Math.round((LO + clamp(u) * (HI - LO)) / C.step) * C.step));
  let inner = false;
  pointer(host, {
    down: e => { const q = uAt(e); inner = !!q && q.r < R1 - .1; drag = true; S.kick(); },
    move: e => { if (!st.on || inner) return; const q = uAt(e); if (!q) return; st.value = snap(q.u); hold = performance.now() / 1000 + HOLD; S.kick(); },
    end: () => { drag = false; if (st.on && !inner) cb.turn(st.value); S.kick(); },
    tap: e => { drag = false; hold = performance.now() / 1000 + HOLD; if (inner) { if (!C.noToggle) { st.on = !st.on; cb.toggle(st.on); } } else if (st.on) { const q = uAt(e); if (q) { st.value = snap(q.u); cb.turn(st.value); } } S.kick(); },
    cancel: () => { drag = false; }
  });
  host.addEventListener("keydown", e => { let d = 0; if (e.key === "ArrowUp" || e.key === "ArrowRight") d = C.step; else if (e.key === "ArrowDown" || e.key === "ArrowLeft") d = -C.step; else if ((e.key === "Enter" || e.key === " ") && !C.noToggle) { e.preventDefault(); st.on = !st.on; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); return; }
    if (d && st.on) { e.preventDefault(); st.value = Math.max(LO, Math.min(HI, st.value + d)); hold = performance.now() / 1000 + HOLD; cb.turn(st.value); S.kick(); } });
  return { S, theme() {}, set(s) { if (s.lo != null && (s.lo !== LO || s.hi !== HI)) { LO = s.lo; HI = s.hi; drawTicks(); } if (drag || performance.now() / 1000 < hold) { if (s.active != null) st.active = s.active; S.kick(); return; } Object.assign(st, s); S.kick(); }, destroy: () => S.destroy() };
}

// Gel switch: head and tail follow with different springs
function GelSwitch(host, C, cb) {
  const HW = 1.25, RR = .5;
  const S = Stage(host, "gel", [p => capsule(p, -HW, HW, RR)], { depth: .22, fitH: 1.0, fitW: 2.3, el: 54, lz: 0 });
  const mat = gelM({ color: 0xffffff, emissive: 0xff5a00, emissiveIntensity: 0 });
  const N = 60, M = 28, tube = Tube(S, N, M, mat), cx = new Float32Array(N), cy = new Float32Array(N), cz = new Float32Array(N), nx = new Float32Array(N), nz = new Float32Array(N).fill(1);
  const light = new T.PointLight(0xff6a12, 0, 2.4, 2); S.sc.add(light); const caus = S.caustic();
  const BL = 1.15, XL = -HW - RR + BL / 2 + .1, XR = HW + RR - BL / 2 - .1;
  const wOn = S.engrave(1.2, .6, new T.Vector3(XL, S.FY + .006, 0)), wOff = S.engrave(1.2, .6, new T.Vector3(XR, S.FY + .006, 0));
  wOn.write([[C.onText || "AN", 300, 400]]); wOff.write([[C.offText || "AUS", 300, 400]]);
  const st = { on: false }; let head = XL + BL / 2, tail = XL - BL / 2, hv = 0, tv = 0, mix = 0, dragX = null, hold = 0;
  const cc = new T.Color();
  S.update = (dt) => {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, c = dragX != null ? dragX : st.on ? XR : XL;
    for (let i = 0; i < n; i++) { const fw = c > (head + tail) / 2, hT = c + BL / 2, tT = c - BL / 2, kf = 260, ks = 70; hv += ((fw ? kf : ks) * (hT - head) - 16 * hv) * h; tv += ((fw ? ks : kf) * (tT - tail) - 16 * tv) * h; head += hv * h; tail += tv * h; if (head - tail < .7) { const m = (head + tail) / 2; head = m + .35; tail = m - .35; } mix += ((st.on ? 1 : 0) - mix) * Math.min(1, 5 * h); }
    const len = head - tail, sq = clamp((len - BL) / BL), y0 = S.FY + .25;
    for (let i = 0; i < N; i++) { const u = i / (N - 1); cx[i] = tail + u * len; cy[i] = y0 + Math.sin(u * Math.PI) * .02; cz[i] = 0; }
    tube.set(cx, cy, cz, nx, nz, .74 * (1 - .25 * sq), .5 * (1 - .3 * sq), null);
    cc.copy(OFFC).lerp(ONC, mix); mat.color.copy(cc); mat.attenuationColor.copy(cc).lerp(ATT, .5); mat.emissiveIntensity = .55 * mix;
    const m = (head + tail) / 2; light.position.set(m, y0 + .1, .1); light.intensity = 3.2 * mix; caus.position.set(m - .2, S.FY + .006, .05); caus.scale.set(len * 1.6, 1, 1); caus.material.opacity = .32 * mix;
    S.level(.12 + .88 * mix);
    return dragX != null || Math.abs(hv) + Math.abs(tv) + Math.abs(c + BL / 2 - head) + Math.abs((st.on ? 1 : 0) - mix) > 1e-3;
  };
  let offX = 0;
  pointer(host, {
    down: e => { const hh = S.hit(e, 0); offX = hh ? (head + tail) / 2 - hh.x : 0; S.kick(); },
    move: e => { const hh = S.hit(e, 0); if (hh) dragX = Math.max(XL, Math.min(XR, hh.x + offX)); S.kick(); },
    end: () => { st.on = dragX != null ? dragX > (XL + XR) / 2 : st.on; dragX = null; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); },
    tap: () => { st.on = !st.on; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); },
    cancel: () => { dragX = null; S.kick(); }
  });
  host.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); st.on = !st.on; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); } });
  return { S, theme() {}, set(s) { if (dragX != null || performance.now() / 1000 < hold) return; Object.assign(st, s); S.kick(); }, destroy: () => S.destroy() };
}

// Gel slider (brightness): gel grows in a pocket, the tip glows
function GelSlider(host, C, cb) {
  const HW = 1.55, RR = .42, SX = -.75;
  const S = Stage(host, "gel", [p => capsule(p, SX - HW, SX + HW, RR)], { depth: .24, fitH: .95, fitW: 3.25, el: 50, lz: 0 });
  const mat = gelM({ vertexColors: true, emissive: 0xffffff, emissiveMap: emisTex(), emissiveIntensity: 1 });
  const N = 90, M = 28, tube = Tube(S, N, M, mat); tube.colorBy(gradAt);
  const cx = new Float32Array(N), cy = new Float32Array(N), cz = new Float32Array(N), nx = new Float32Array(N), nz = new Float32Array(N).fill(1);
  const X0 = SX - HW - RR + .06, XM = SX + HW + RR - .06, MIN = .62;
  const light = new T.PointLight(0xff6a12, 0, 2.2, 2), light2 = new T.PointLight(0xff8a3c, 0, 2, 2); S.sc.add(light, light2); const caus = S.caustic();
  const txt = S.engrave(1.7, 1.0, new T.Vector3(SX + HW + RR + 1.05, .004, .05));
  const st = { on: false, target: .5 }; let val = 0, vel = 0, slosh = 0, sloshV = 0, drag = false, hold = 0, shown = -1;
  S.update = (dt, now) => {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, tg = st.on ? st.target : 0;
    for (let i = 0; i < n; i++) { const a = 150 * (tg - val) - 15 * vel; vel += a * h; val += vel * h; sloshV += (-110 * slosh - 6 * sloshV - a * .005) * h; slosh += sloshV * h; }
    const L = MIN + Math.max(0, val) * (XM - X0 - MIN), y0 = S.FY + .2;
    for (let i = 0; i < N; i++) { const u = i / (N - 1); cx[i] = X0 + u * L; cy[i] = y0 + Math.sin(u * Math.PI) * .03; cz[i] = 0; nx[i] = 0; }
    tube.set(cx, cy, cz, nx, nz, .62, .4, u => 1 + slosh * Math.sin(u * Math.PI * 2.5 - now * 10) * Math.sin(u * Math.PI));
    const lv = clamp(val); light.position.set(X0 + L - .15, y0 + .1, .05); light.intensity = 3.2 * lv; light2.position.set(X0 + L * .6, y0, .1); light2.intensity = 1.6 * lv;
    caus.position.set(X0 + L * .6, S.FY + .006, .1); caus.scale.set(L * 1.4, 1, 1); caus.material.opacity = .34 * lv; mat.emissiveIntensity = .25 + .75 * lv; S.level(.12 + .88 * lv);
    const v = st.on ? Math.round(st.target * 100) : 0; if (v !== shown) { shown = v; txt.write(v ? [[v + "%", 330, 380], [C.sub || "", 96, 520]] : [[C.offText || "AUS", 260, 380]]); }
    return drag || Math.abs(tg - val) + Math.abs(vel) + Math.abs(slosh) + Math.abs(sloshV) > 1e-4;
  };
  const vAt = e => { const hh = S.hit(e, S.FY + .2); return hh ? clamp((hh.x - X0 - MIN) / (XM - X0 - MIN)) : null; };
  const setV = v => { st.on = true; st.target = Math.max(.01, Math.round(v * 100) / 100); hold = performance.now() / 1000 + HOLD; };
  pointer(host, {
    down: () => { drag = true; S.kick(); },
    move: e => { const v = vAt(e); if (v != null) setV(v); S.kick(); },
    end: () => { drag = false; cb.value(Math.round(st.target * 100)); S.kick(); },
    tap: e => { drag = false; const v = vAt(e); hold = performance.now() / 1000 + HOLD; if (v == null || v < .04) { st.on = !st.on; cb.toggle(st.on); } else { setV(v); cb.value(Math.round(st.target * 100)); } S.kick(); },
    cancel: () => { drag = false; }
  });
  host.addEventListener("keydown", e => { let d = 0; if (e.key === "ArrowRight" || e.key === "ArrowUp") d = .05; else if (e.key === "ArrowLeft" || e.key === "ArrowDown") d = -.05; else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); st.on = !st.on; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); return; }
    if (d) { e.preventDefault(); setV(Math.min(1, (st.on ? st.target : 0) + d)); cb.value(Math.round(st.target * 100)); S.kick(); } });
  return { S, theme() {}, set(s) { if (drag || performance.now() / 1000 < hold) return; Object.assign(st, s); S.kick(); }, destroy: () => S.destroy() };
}

// Gel cover: a soft gel blind with slat ridges in a window opening
function GelCover(host, C, cb) {
  const X0 = -3.0, X1 = .9, ZT = -1.25, H = 2.5, W = X1 - X0, XC = (X0 + X1) / 2;
  const S = Stage(host, "gel", [p => rrect(p, X0, -H / 2, X1, H / 2, .22)], { depth: .34, fitH: 1.75, fitW: 3.55, el: 52, lz: .05, cx: -.15 });
  const sky = document.createElement("canvas"); sky.width = 8; sky.height = 256; { const g = sky.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256); [[0, "#9cc4ee"], [.55, "#e4effa"], [1, "#fff1dc"]].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); }
  const skyT = new T.CanvasTexture(sky); skyT.encoding = T.sRGBEncoding; const skyM = new T.MeshBasicMaterial({ map: skyT, toneMapped: false });
  const skyP = new T.Mesh(new T.PlaneGeometry(W, H), skyM); skyP.rotation.x = -Math.PI / 2; skyP.position.set(XC, S.FY + .004, 0); S.sc.add(skyP);
  const NX = 48, NZ = 60, bg = new T.BoxGeometry(1, 1, 1, NX, 2, NZ), P = bg.attributes.position, U = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { U[3 * i] = P.getX(i) + .5; U[3 * i + 1] = P.getY(i) + .5; U[3 * i + 2] = P.getZ(i) + .5; }
  const col = new Float32Array(P.count * 3), uv2 = bg.attributes.uv, tc = new T.Color();
  for (let i = 0; i < P.count; i++) { const w = U[3 * i + 2]; gradAt(Math.pow(w, 2.2) * .9, tc); col[3 * i] = tc.r; col[3 * i + 1] = tc.g; col[3 * i + 2] = tc.b; uv2.setXY(i, Math.pow(w, 3), .5); }
  bg.setAttribute("color", new T.BufferAttribute(col, 3)); uv2.needsUpdate = true;
  const mat = gelM({ vertexColors: true, emissive: 0xffffff, emissiveMap: emisTex(), emissiveIntensity: .9, transmission: .62, thickness: .4 });
  const mesh = new T.Mesh(bg, mat); mesh.castShadow = true; mesh.frustumCulled = false; S.sc.add(mesh);
  const lights = [0, 1, 2].map(() => { const l = new T.PointLight(0xff6a12, 0, 2.2, 2); S.sc.add(l); return l; }); const caus = S.caustic();
  const txt = S.engrave(2.2, 1.3, new T.Vector3(2.15, .004, .1));
  const PITCH = .26, TH = .2, RAD = .16;
  const st = { pos: 0, target: 0, moving: 0 }; let shown_pos = -1, vis = 0, vel = 0, sag = 0, sagV = 0, drag = false, hold = 0, shown = "";
  S.update = (dt) => {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, goal = drag ? st.target : st.pos, d = goal - vis; let v = 0;
    if (Math.abs(d) > 1e-4) { const step = d * Math.min(1, dt * (drag ? 18 : 6)); vis += step; v = step / dt; }
    for (let i = 0; i < n; i++) { sagV += (-150 * sag - 6 * sagV + (v - vel) / dt * .0009) * h; sag += sagV * h; } vel = v;
    const c = 1 - vis, L = Math.max(.12, c * (H + .1)), zb = ZT - .05 + L, y0 = S.FY + .2;
    for (let i = 0; i < P.count; i++) { const u = U[3 * i], vv = U[3 * i + 1], w = U[3 * i + 2];
      const ex = Math.min(u, 1 - u) * (W - .08), ez = (1 - w) * L, e = Math.min(ex, ez, RAD), round = Math.sqrt(Math.max(0, 1 - Math.pow(1 - e / RAD, 2)));
      const rib = 1 + .32 * Math.max(0, Math.cos(2 * Math.PI * (L - w * L) / PITCH)), handle = 1 + .6 * Math.exp(-ez / .12);
      P.setXYZ(i, X0 + .04 + u * (W - .08), y0 + (vv - .5) * TH * rib * handle * (.35 + .65 * round), ZT - .05 + w * L + sag * Math.sin(Math.PI * u) * Math.pow(w, 3)); }
    P.needsUpdate = true; bg.computeVertexNormals();
    lights.forEach((l, i) => { l.position.set(X0 + W * (i + 1) / 4, S.FY + .35, zb + sag); l.intensity = 1.8 * (1 - vis * .6); });
    caus.position.set(XC, S.FY + .006, zb + .25); caus.scale.set(W * 1.1, .7, 1); caus.material.opacity = .35;
    skyM.color.setScalar(.55 + .45 * vis); S.level(.15 + .85 * vis);
    const tv = Math.round(st.target * 100), k = tv + "|" + st.moving; if (k !== shown) { shown = k; txt.write([[tv + "%", 330, 360], [st.moving > 0 ? (C.upText || "FÄHRT HOCH") : st.moving < 0 ? (C.downText || "FÄHRT RUNTER") : tv ? (C.openText || "OFFEN") : (C.closedText || "ZU"), 96, 500]]); }
    return drag || Math.abs(goal - vis) > 1e-4 || Math.abs(sag) + Math.abs(sagV) > 1e-4;
  };
  const vAt = e => { const hh = S.hit(e, S.FY + .2); return hh ? 1 - (hh.z - ZT) / H : null; };
  let off = 0, grab = false;
  pointer(host, {
    down: e => { const v = vAt(e); if (v == null) return; grab = Math.abs(v - vis) < .18; off = grab ? vis - v : 0; S.kick(); },
    start: () => { if (grab) drag = true; },
    move: e => { if (!drag) return; const v = vAt(e); if (v == null) return; let t = clamp(v + off); if (t < .02) t = 0; if (t > .98) t = 1; st.target = Math.round(t * 100) / 100; hold = performance.now() / 1000 + HOLD; S.kick(); },
    end: () => { if (!drag) return; drag = false; sagV += 1.2; cb.value(Math.round(st.target * 100)); S.kick(); },
    tap: e => { const v = vAt(e); if (v == null) return; let t = clamp(v); if (t < .03) t = 0; if (t > .97) t = 1; st.target = Math.round(t * 100) / 100; hold = performance.now() / 1000 + HOLD; cb.value(Math.round(st.target * 100)); S.kick(); },
    cancel: () => { drag = false; }
  });
  host.addEventListener("keydown", e => { let d = 0; if (e.key === "ArrowUp") d = .1; else if (e.key === "ArrowDown") d = -.1; if (d) { e.preventDefault(); st.target = Math.round(clamp(st.target + d) * 10) / 10; hold = performance.now() / 1000 + HOLD; cb.value(Math.round(st.target * 100)); S.kick(); } });
  return { S, theme() {}, set(s) { if (s.pos != null) st.pos = s.pos; if (s.moving != null) st.moving = s.moving; if (!drag && performance.now() / 1000 >= hold && s.target != null) st.target = s.target; S.kick(); }, destroy: () => S.destroy() };
}

// Gel buttons (scenes): domes that squash when pressed
function GelButtons(host, C, cb) {
  const n = C.items.length, gap = 1.9, xs = C.items.map((_, i) => (i - (n - 1) / 2) * gap), RH = .62;
  const S = Stage(host, "gel", xs.map(x => p => circ(p, RH, x, .18)), { depth: .2, fitH: 1.25, fitW: Math.max(2.3, (n - 1) * gap / 2 + 1.2), el: 54, lz: 0 });
  const domes = xs.map((x, i) => { const mat = gelM({ color: 0xffffff, emissive: 0xff5a00, emissiveIntensity: 0 });
    const m = new T.Mesh(new T.SphereGeometry(.5, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.castShadow = true; m.position.set(x, S.FY + .004, -.18); m.scale.set(1, .95, 1); S.sc.add(m);
    const l = new T.PointLight(0xff6a12, 0, 2, 2); l.position.set(x, S.FY + .25, -.1); S.sc.add(l);
    const c = S.caustic(); c.position.set(x + .1, S.FY + .006, -.1); c.scale.set(1.3, 1.3, 1);
    S.engrave(1.6, .4, new T.Vector3(x, .004, .62)).write([[C.items[i].name.toUpperCase(), 150, 180]]);
    return { m, mat, l, c, sq: 0, sv: 0, mix: 0 }; });
  let act = -1;
  S.update = (dt) => { const k = Math.max(1, Math.ceil(dt * 240)), h = dt / k; let busy = false;
    domes.forEach((d, i) => { for (let j = 0; j < k; j++) { d.sv += (-220 * d.sq - 9 * d.sv) * h; d.sq += d.sv * h; d.mix += ((i === act ? 1 : 0) - d.mix) * Math.min(1, 5 * h); }
      const s = d.sq; d.m.scale.set(1 + .3 * s, .95 * (1 - .6 * s), 1 + .3 * s);
      d.mat.color.copy(OFFC).lerp(ONC, d.mix); d.mat.attenuationColor.copy(d.mat.color).lerp(ATT, .5); d.mat.emissiveIntensity = .55 * d.mix + Math.max(0, s) * 1.2;
      d.l.intensity = 2.6 * d.mix + Math.max(0, s) * 4; d.c.material.opacity = .3 * d.mix;
      busy = busy || Math.abs(d.sq) + Math.abs(d.sv) + Math.abs((i === act ? 1 : 0) - d.mix) > 1e-3; });
    S.level(act < 0 ? .1 : .55); return busy; };
  const press = i => { domes[i].sv += 9; act = i; cb.press(i); S.kick(); };
  pointer(host, { tap: e => { const hh = S.hit(e, S.FY + .2); if (!hh) return; let bi = -1, bd = 1e9; xs.forEach((x, i) => { const d = Math.hypot(hh.x - x, hh.z + .18); if (d < bd) { bd = d; bi = i; } }); if (bd < RH + .5) press(bi); } });
  host.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); act = ((act < 0 ? 0 : act) + k + n) % n; S.kick(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(act < 0 ? 0 : act); } });
  return { S, theme() {}, set(s) { if (s.active != null && s.active !== act) { act = s.active; S.kick(); } }, destroy: () => S.destroy() };
}

// Gel venetian blind: soft gel slats that tilt, plus a small gel slider for the slat angle
function GelBlind(host, C, cb) {
  const X0 = -3.0, X1 = .9, ZT = -1.25, H = 2.5, W = X1 - X0, XC = (X0 + X1) / 2, tilt = !!C.tilt;
  const TX0 = 1.3, TX1 = 3.1, TZ = .9, TRr = .28;
  const holes = [p => rrect(p, X0, -H / 2, X1, H / 2, .22)]; if (tilt) holes.push(p => capsule(p, TX0 + TRr, TX1 - TRr, TRr, -TZ));
  const S = Stage(host, "gel", holes, { depth: .34, fitH: 1.75, fitW: 3.55, el: 52, lz: .05, cx: -.15 });
  const sky = document.createElement("canvas"); sky.width = 8; sky.height = 256; { const g = sky.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256); [[0, "#9cc4ee"], [.55, "#e4effa"], [1, "#fff1dc"]].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); }
  const skyT = new T.CanvasTexture(sky); skyT.encoding = T.sRGBEncoding; const skyM = new T.MeshBasicMaterial({ map: skyT, toneMapped: false });
  const skyP = new T.Mesh(new T.PlaneGeometry(W, H), skyM); skyP.rotation.x = -Math.PI / 2; skyP.position.set(XC, S.FY + .004, 0); S.sc.add(skyP);
  const PITCH = .2, NS = Math.ceil(H / PITCH) + 1, tc = new T.Color();
  const slatG = new T.CapsuleGeometry(.085, W - .34, 6, 18); slatG.rotateZ(Math.PI / 2);
  const slats = []; for (let i = 0; i < NS; i++) { gradAt(.12 + .18 * i / NS, tc); const m = new T.Mesh(slatG, gelM({ color: tc.clone(), emissive: 0xff5a00, emissiveIntensity: 0 })); m.castShadow = true; m.scale.set(1, .38, 1.15); m.position.set(XC, S.FY + .2, ZT + .1 + i * PITCH); S.sc.add(m); slats.push(m); }
  const railM = gelM({ color: 0xf0560c, emissive: 0xff5a00, emissiveIntensity: .6 }); const rail = new T.Mesh(new T.CapsuleGeometry(.12, W - .3, 6, 18).rotateZ(Math.PI / 2), railM); rail.castShadow = true; rail.scale.set(1, .7, 1); rail.position.set(XC, S.FY + .22, 0); S.sc.add(rail);
  const lights = [0, 1, 2].map(() => { const l = new T.PointLight(0xff6a12, 0, 2.2, 2); S.sc.add(l); return l; }); const caus = S.caustic();
  const txt = S.engrave(2.2, 1.3, new T.Vector3(2.2, .004, tilt ? -.45 : .1));
  let tube = null, tcx, tcy, tcz, tnx, tnz, tlab;
  if (tilt) { const N = 50; tube = Tube(S, N, 22, gelM({ vertexColors: true, emissive: 0xffffff, emissiveMap: emisTex(), emissiveIntensity: .8 })); tube.colorBy(gradAt); tube.N = N;
    tcx = new Float32Array(N); tcy = new Float32Array(N); tcz = new Float32Array(N).fill(TZ); tnx = new Float32Array(N); tnz = new Float32Array(N).fill(1);
    tlab = S.engrave(1.6, .32, new T.Vector3((TX0 + TX1) / 2, .004, TZ + .42)); tlab.write([[C.tiltText, 130, 150]]); }
  const st = { pos: 0, target: 0, tilt: 0, tiltTarget: 0, moving: 0, tiltNA: false }; let vis = -1, vt = -1, tg = 0, drag = 0, hold = 0, shown = "", naShown = null;
  S.update = (dt) => {
    if (vis < 0) vis = drag === 1 ? st.target : st.pos; if (vt < 0) vt = st.tilt;
    const goal = drag === 1 ? st.target : st.pos, d = goal - vis; if (Math.abs(d) > 1e-4) vis += d * Math.min(1, dt * (drag === 1 ? 18 : 5));
    const gt = drag === 2 ? st.tiltTarget : st.tilt, d2 = gt - vt; if (Math.abs(d2) > 1e-4) vt += d2 * Math.min(1, dt * (drag === 2 ? 18 : 6));
    tg += ((drag === 2 ? st.tiltTarget : st.tiltTarget) - tg) * Math.min(1, dt * 14);
    const zb = ZT + (1 - vis) * H, ang = lerp(1.25, .12, tilt ? vt : 1);
    slats.forEach(m => { m.visible = m.position.z < zb - .08 && vis < .995; m.rotation.x = ang; });
    rail.visible = vis < .995; rail.position.z = Math.max(ZT + .1, zb - .02);
    lights.forEach((l, i) => { l.position.set(X0 + W * (i + 1) / 4, S.FY + .35, rail.position.z); l.intensity = 1.6 * (1 - vis * .6); });
    caus.position.set(XC, S.FY + .006, rail.position.z + .25); caus.scale.set(W * 1.1, .7, 1); caus.material.opacity = .32;
    const light = (.5 + .5 * vis) * (tilt ? lerp(.7, 1, vt) : 1); skyM.color.setScalar(light); S.level(.15 + .85 * vis * (tilt ? lerp(.6, 1, vt) : 1));
    if (tube && naShown !== st.tiltNA) { naShown = st.tiltNA; tube.mesh.visible = !st.tiltNA; tlab.write([[st.tiltNA ? C.naText : C.tiltText, 130, 150]]); }
    if (tube) { const N = tube.N, L = .5 + tg * (TX1 - TX0 - .6); for (let i = 0; i < N; i++) { const u = i / (N - 1); tcx[i] = TX0 + .04 + u * L; tcy[i] = S.FY + .16; } tube.set(tcx, tcy, tcz, tnx, tnz, .46, .32, null); }
    const tv = Math.round((drag === 1 ? st.target : st.target) * 100), k = tv + "|" + st.moving + "|" + Math.round(tg * 100);
    if (k !== shown) { shown = k; txt.write([[tv + "%", 330, 360], [st.moving > 0 ? C.upText : st.moving < 0 ? C.downText : tv ? C.openText : C.closedText, 96, 500]]); }
    return !!drag || Math.abs(goal - vis) + Math.abs(gt - vt) + Math.abs(st.tiltTarget - tg) > 1e-4;
  };
  const at = e => { const h = S.hit(e, S.FY + .2); if (!h) return null; if (tilt && h.x > X1 + .25 && h.z > TZ - .5) return st.tiltNA ? null : { isT: true, v: clamp((h.x - TX0 - .2) / (TX1 - TX0 - .4)) }; return { isT: false, v: clamp(1 - (h.z - ZT) / H) }; };
  const now = () => performance.now() / 1000;
  pointer(host, {
    down: e => { const q = at(e); if (!q) return; drag = 0; host._q = q; S.kick(); },
    start: () => { const q = host._q; if (!q) return; drag = q.isT ? 2 : (Math.abs(q.v - vis) < .2 ? 1 : 0); },
    move: e => { if (!drag) return; const q = at(e); if (!q) return; if (drag === 1 && !q.isT) st.target = Math.round(q.v * 100) / 100; if (drag === 2) st.tiltTarget = Math.round(q.v * 100) / 100; hold = now() + HOLD; S.kick(); },
    end: () => { if (!drag) return; hold = now() + HOLD; if (drag === 1) cb.value(Math.round(st.target * 100)); else cb.tilt(Math.round(st.tiltTarget * 100)); drag = 0; S.kick(); },
    tap: e => { const q = at(e); if (!q) return; hold = now() + HOLD; let v = q.v; if (v < .03) v = 0; if (v > .97) v = 1; if (q.isT) { st.tiltTarget = Math.round(v * 100) / 100; cb.tilt(Math.round(v * 100)); } else { st.target = Math.round(v * 100) / 100; cb.value(Math.round(v * 100)); } S.kick(); },
    cancel: () => { drag = 0; }
  });
  host.addEventListener("keydown", e => { let d = 0; if (e.key === "ArrowUp" || e.key === "ArrowRight") d = .1; else if (e.key === "ArrowDown" || e.key === "ArrowLeft") d = -.1;
    if (d) { e.preventDefault(); hold = now() + HOLD; if (e.shiftKey && tilt && !st.tiltNA) { st.tiltTarget = Math.round(clamp(st.tiltTarget + d) * 10) / 10; cb.tilt(Math.round(st.tiltTarget * 100)); } else { st.target = Math.round(clamp(st.target + d) * 10) / 10; cb.value(Math.round(st.target * 100)); } S.kick(); } });
  return { S, theme() {}, set(s) { if (s.pos != null) st.pos = s.pos; if (s.tilt != null) st.tilt = s.tilt; if (s.moving != null) st.moving = s.moving; if (s.tiltNA != null) st.tiltNA = s.tiltNA; if (!drag && now() >= hold) { if (s.target != null) st.target = s.target; if (s.tilt != null) st.tiltTarget = s.tilt; } S.kick(); }, destroy: () => S.destroy() };
}
