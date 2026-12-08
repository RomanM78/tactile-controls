// ---------------------------------------------------------------------------
// Machined style: satin slab, polished chamfers, metal puck with ribbed rim,
// glass lid with drop ripple, light seam
// ---------------------------------------------------------------------------
function Puck(S, R, H) {
  const g = new T.Group(); S.sc.add(g); const spin = new T.Group(); g.add(spin);
  const ribM = new T.MeshPhysicalMaterial({ color: 0x8c8f96, roughness: .22, metalness: 1, envMapIntensity: 1.35 });
  const polM = new T.MeshPhysicalMaterial({ color: 0xb4b7be, metalness: 1, roughness: .12, envMapIntensity: 1.4 });
  const capM = new T.MeshPhysicalMaterial({ color: 0x1b1c20, roughness: .25, clearcoat: .9, clearcoatRoughness: .15 });
  const base = new T.Mesh(new T.CylinderGeometry(R - .05, R - .05, H * .22, 96), new T.MeshPhysicalMaterial({ color: 0x1d1e22, metalness: .6, roughness: .45 })); base.position.y = H * .11; base.castShadow = true; g.add(base);
  const low = new T.Mesh(new T.TorusGeometry(R - .035, R * .015, 10, 128), polM); low.rotation.x = Math.PI / 2; low.position.y = H * .23; spin.add(low);
  const SH = H * .52, ribs = Math.round(R * 104), segs = ribs * 8;
  const rg = new T.CylinderGeometry(R, R, SH, segs, 1, true);
  { const P = rg.attributes.position, d = Math.min(.022, R * .016); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), th = Math.atan2(z, x), w = .5 + .5 * Math.cos(th * ribs), rr = R - d + d * Math.pow(w, .6), l = Math.hypot(x, z) || 1; P.setX(i, x / l * rr); P.setZ(i, z / l * rr); } rg.computeVertexNormals(); }
  const side = new T.Mesh(rg, ribM); side.position.y = H * .24 + SH / 2; side.castShadow = true; spin.add(side);
  const b = R * .065, fp = [new T.Vector2(R, H * .76)]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; fp.push(new T.Vector2(R - b + Math.cos(a) * b, H - b - .02 + Math.sin(a) * b)); } fp.push(new T.Vector2(R - b - .01, H - .02));
  const bev = new T.Mesh(new T.LatheGeometry(fp, 128), polM); bev.castShadow = true; spin.add(bev);
  // engraved index notches on the bevel so turning is visible
  const notchM = new T.MeshStandardMaterial({ color: 0x141518, roughness: .6 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, n = new T.Mesh(new T.BoxGeometry(b * 1.4, .02, .018), notchM); n.position.set(Math.cos(a) * (R - b * .55), H - .035, -Math.sin(a) * (R - b * .55)); n.rotation.y = a; spin.add(n); }
  const GR = R - b - .01;
  const cap = new T.Mesh(new T.CylinderGeometry(GR, GR, .04, 96), capM); cap.position.y = H - .045; cap.receiveShadow = true; g.add(cap);
  const face = canvasTex(512, 512), faceP = new T.Mesh(new T.CircleGeometry(GR - .01, 96), new T.MeshBasicMaterial({ map: face.t, transparent: true, toneMapped: false, depthWrite: false }));
  faceP.rotation.x = -Math.PI / 2; faceP.position.y = H - .022; g.add(faceP);
  const gg = new T.RingGeometry(0, GR, 96, 24), gP = gg.attributes.position, b2 = new Float32Array(gP.count * 2); for (let i = 0; i < gP.count; i++) { b2[2 * i] = gP.getX(i); b2[2 * i + 1] = gP.getY(i); }
  const glass = new T.Mesh(gg, new T.MeshPhysicalMaterial({ color: 0x05060a, transparent: true, opacity: .32, roughness: .03, metalness: .2, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.4, depthWrite: false }));
  glass.rotation.x = -Math.PI / 2; glass.position.y = H - .012; glass.renderOrder = 2; g.add(glass);
  const rp = canvasTex(256, 256), rpP = new T.Mesh(new T.CircleGeometry(GR, 96), new T.MeshBasicMaterial({ map: rp.t, transparent: true, depthWrite: false, toneMapped: false }));
  rpP.rotation.x = -Math.PI / 2; rpP.position.y = H - .008; rpP.renderOrder = 3; g.add(rpP);
  const under = [0, 1].map(() => { const l = new T.PointLight(AMB, 0, R * 2.2, 2); S.sc.add(l); return l; });
  const P = { g, spin, R, H, GR, drops: [], press: 0, pressV: 0, rip: false };
  // Drops always start in the centre of the lid
  P.drop = () => { P.drops.push({ x: 0, y: 0, t: performance.now() / 1000 }); P.pressV -= .9; };
  P.glow = (col, lv) => under.forEach((l, i) => { l.color.set(col); l.intensity = 1.4 * lv; l.position.set(g.position.x + (i ? R * .7 : -R * .7), S.FY + .12, g.position.z + .2); });
  P.step = (dt, now) => {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { P.pressV += (-260 * P.press - 14 * P.pressV) * h; P.press += P.pressV * h; }
    for (let i = P.drops.length - 1; i >= 0; i--) if (now - P.drops[i].t > 3) P.drops.splice(i, 1);
    if (P.drops.length || P.rip) {
      const k = GR / .95;
      for (let i = 0; i < gP.count; i++) { const x = b2[2 * i], y = b2[2 * i + 1]; let z = 0; for (const d of P.drops) { const t = now - d.t, rr = Math.hypot(x - d.x, y - d.y) / k, f = rr - 1.3 * t; if (f > .05) continue; z += .02 * k * Math.exp(-f * f / .09) * Math.exp(-t) * Math.min(1, t * 8) * Math.cos(30 * f) / (1 + 2.2 * rr); } gP.setZ(i, z * Math.min(1, (GR - Math.hypot(x, y)) * 12)); }
      gP.needsUpdate = true; gg.computeVertexNormals();
      const c = rp.g, Z = 256, m = Z / 2, u = m / GR; c.clearRect(0, 0, Z, Z); c.save(); c.beginPath(); c.arc(m, m, m - 1, 0, Math.PI * 2); c.clip();
      for (const d of P.drops) { const t = now - d.t, fade = Math.exp(-t) * Math.min(1, t * 10), cx = m + d.x * u, cy = m - d.y * u;
        for (let j = 0; j < 4; j++) { const Rr = (1.3 * t - j * .2) * k * u; if (Rr <= 1) continue; const a = fade * (1 - j * .22); c.lineWidth = 2.6 - j * .4; c.strokeStyle = "rgba(255,255,255," + (.42 * a).toFixed(3) + ")"; c.shadowColor = "#fff"; c.shadowBlur = 4; c.beginPath(); c.arc(cx, cy, Rr, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0; c.lineWidth = 3 - j * .5; c.strokeStyle = "rgba(0,0,0," + (.35 * a).toFixed(3) + ")"; c.beginPath(); c.arc(cx, cy, Rr + 3.5, 0, Math.PI * 2); c.stroke(); }
        if (t < .35) { const gr = c.createRadialGradient(cx, cy, 0, cx, cy, 18); gr.addColorStop(0, "rgba(255,255,255," + (.6 * (1 - t / .35)).toFixed(3) + ")"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(cx - 18, cy - 18, 36, 36); } }
      c.restore(); rp.t.needsUpdate = true; P.rip = P.drops.length > 0;
    }
    return P.rip || Math.abs(P.press) + Math.abs(P.pressV) > 1e-4;
  };
  P.text = (big, small, col, glowCol) => { const c = face.g, Z = 512, m = Z / 2; c.clearRect(0, 0, Z, Z); c.save(); c.translate(m, 0); c.scale(.84, 1); c.textAlign = "center"; c.textBaseline = "alphabetic";
    let fs = 190; c.font = "500 " + fs + "px " + FONT; const w = c.measureText(big).width; if (w > 380) { fs = Math.floor(fs * 380 / w); c.font = "500 " + fs + "px " + FONT; }
    c.fillStyle = col; c.shadowColor = glowCol; for (const bl of [26, 9]) { c.shadowBlur = bl; c.globalAlpha = .45; c.fillText(big, 0, small ? 300 : 320); } c.globalAlpha = 1; c.shadowBlur = 4; c.fillText(big, 0, small ? 300 : 320);
    if (small) { c.shadowBlur = 0; c.font = "500 44px " + FONT; c.fillStyle = "rgba(190,192,200,.8)"; c.fillText(small, 0, 372); } c.restore(); face.t.needsUpdate = true; };
  P.theme = day => ribM.color.set(day ? 0xb5b8be : 0x8c8f96);
  return P;
}

const HOLD = 4; // seconds in which incoming states do not override a user action

// Rotary dial (thermostat, volume): sinks flush when off, rises when on
function MachinedDial(host, C, cb) {
  const RH = 1.5, S = Stage(host, "machined", [p => circ(p, RH)], { depth: .62, fitH: 2.0, fitW: 2.95 });
  const P = Puck(S, 1.38, .64);
  let LO = C.lo, HI = C.hi; const ang = v => T.MathUtils.degToRad(225 - (v - LO) / (HI - LO) * 270);
  const st = { on: true, value: (LO + HI) / 2, active: false };
  let lift = .64, liftV = 0, glow = 1, shown = null, rot = ang(st.value), rotV = 0, drag = false, hold = 0;
  const ring = canvasTex(1024, 1024), RW = 6.6, ringP = new T.Mesh(new T.PlaneGeometry(RW, RW), new T.MeshBasicMaterial({ map: ring.t, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  ringP.rotation.x = -Math.PI / 2; ringP.position.y = .004; S.sc.add(ringP);
  const mark = new T.Mesh(new T.CapsuleGeometry(.025, .26, 4, 12), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); mark.rotation.z = Math.PI / 2; mark.position.set(1.38 - .36, 0, 0); const mg = new T.Group(); mg.position.y = .62; mg.add(mark); P.g.add(mg);
  const tick = C.tick || ((HI - LO) > 40 ? 5 : 1), big = C.big || ((HI - LO) > 40 ? 25 : 3);
  const draw = () => {
    const g = ring.g, Z = 1024, c = Z / 2, u = Z / RW, R0 = 1.92, gr = S.day ? "rgba(60,64,72,.45)" : "rgba(0,0,0,.75)", gh = S.day ? "rgba(255,255,255,.8)" : "rgba(255,255,255,.08)", tk = S.day ? "rgba(110,112,120,.55)" : "rgba(160,162,170,.5)", ink = S.day ? "rgba(108,110,118,.9)" : "rgba(150,152,160,.9)";
    g.clearRect(0, 0, Z, Z);
    for (const [rr, w] of [[RH + .2, 3.5], [R0 + .3, 2.5]]) { g.lineWidth = w; g.strokeStyle = gh; g.beginPath(); g.arc(c, c + 1.5, rr * u, 0, Math.PI * 2); g.stroke(); g.strokeStyle = gr; g.beginPath(); g.arc(c, c, rr * u, 0, Math.PI * 2); g.stroke(); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "500 30px " + FONT;
    const first = Math.ceil(LO / tick) * tick;
    for (let v = first; v <= HI + 1e-6; v += tick) { const a = ang(v), bg = Math.abs(v / big - Math.round(v / big)) < 1e-6, r0 = (R0 + .4) * u, r1 = (R0 + (bg ? .56 : .48)) * u; g.lineCap = "round"; g.lineWidth = bg ? 4.5 : 2.5; g.strokeStyle = tk; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c - Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c - Math.sin(a) * r1); g.stroke(); if (bg) { g.fillStyle = ink; const rt = (R0 + .78) * u; g.fillText(String(Math.round(v)), c + Math.cos(a) * rt, c - Math.sin(a) * rt); } }
    if (glow > .01) { const col = "255,110,20", a0 = -ang(LO), a1 = -ang(st.value);
      for (const [w, al, bl] of [[30, .12, 20], [13, .35, 10], [4.5, 1, 0]]) { g.save(); g.globalAlpha = al * glow; g.shadowColor = `rgba(${col},1)`; g.shadowBlur = bl; g.lineCap = "round"; g.lineWidth = w; g.strokeStyle = w < 5 ? "#ffd2a0" : `rgb(${col})`; g.beginPath(); g.arc(c, c, R0 * u, a0, a1, false); g.stroke(); g.restore(); } }
    ring.t.needsUpdate = true;
    if (st.on) P.text(C.fmt(st.value), C.sub(st), st.active ? "#ff8a2a" : "#ffffff", st.active ? "rgba(255,120,30,.85)" : "rgba(255,255,255,.7)"); else P.text(C.offText || "AUS", "", "#9fc4ff", "rgba(150,190,255,.8)");
  };
  S.redraw = () => { shown = null; S.kick(); };
  S.update = (dt, now) => {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, lt = st.on ? .64 : 0, rt = ang(st.value);
    for (let i = 0; i < n; i++) { liftV += (170 * (lt - lift) - (st.on ? 11 : 20) * liftV) * h; lift += liftV * h; rotV += (180 * (rt - rot) - 16 * rotV) * h; rot += rotV * h; }
    const pb = P.step(dt, now); P.g.position.y = -.62 + lift + P.press; mg.rotation.y = rot; P.spin.rotation.y = rot;
    const g0 = glow; glow += ((st.on ? 1 : 0) - glow) * Math.min(1, dt * 5);
    const k = [st.value, st.on, st.active, S.day, LO, HI].join(); if (k !== shown || Math.abs(g0 - glow) > .002) { shown = k; draw(); }
    const lv = glow * clamp(lift / .64) * (st.active ? 1 : .35); S.seams[0].opacity = lv; P.glow(AMB, lv * 1.6);
    return pb || drag || Math.abs(lt - lift) + Math.abs(liftV) + Math.abs(rt - rot) + Math.abs(rotV) + Math.abs((st.on ? 1 : 0) - glow) > 1e-3;
  };
  let a = 0, acc = 0, v0 = 0;
  const angAt = e => { const hh = S.hit(e, .3); return hh ? Math.atan2(-hh.z, hh.x) : null; };
  const snap = v => Math.max(LO, Math.min(HI, Math.round(v / C.step) * C.step));
  pointer(host, {
    down: e => { const hh = S.hit(e, P.g.position.y + .64); if (hh) P.drop(hh.x, hh.z); a = angAt(e); acc = 0; v0 = st.value; drag = true; S.kick(); },
    move: e => { if (!st.on) return; const b = angAt(e); if (b == null || a == null) return; let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; acc += d; a = b; st.value = snap(v0 - acc * (HI - LO) / (1.5 * Math.PI)); hold = performance.now() / 1000 + HOLD; S.kick(); },
    end: () => { drag = false; if (st.on) cb.turn(st.value); S.kick(); },
    tap: () => { drag = false; if (C.noToggle) return; st.on = !st.on; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); },
    cancel: () => { drag = false; }
  });
  host.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !C.noToggle) { e.preventDefault(); P.drops.push({ x: 0, y: 0, t: performance.now() / 1000 }); P.pressV -= .9; st.on = !st.on; hold = performance.now() / 1000 + HOLD; cb.toggle(st.on); S.kick(); return; }
    let d = 0; if (e.key === "ArrowUp" || e.key === "ArrowRight") d = C.step; else if (e.key === "ArrowDown" || e.key === "ArrowLeft") d = -C.step; if (d && st.on) { e.preventDefault(); st.value = snap(st.value + d); hold = performance.now() / 1000 + HOLD; cb.turn(st.value); S.kick(); } });
  return { S, theme: d => { S.theme(d); P.theme(d); shown = null; S.kick(); },
    set(s) { if (s.lo != null) { LO = s.lo; HI = s.hi; } if (drag || performance.now() / 1000 < hold) { if (s.active != null) st.active = s.active; S.kick(); return; } Object.assign(st, s); S.kick(); },
    destroy: () => S.destroy() };
}

// Rail with a small puck: kind = "switch" | "slider" | "cover"
function MachinedRail(host, kind, C, cb) {
  const HW = kind === "switch" ? 1.1 : 2.6, RR = kind === "switch" ? .66 : .6;
  const S = Stage(host, "machined", [p => capsule(p, -HW, HW, RR)], { depth: .44, fitH: 1.15, fitW: kind === "switch" ? 2.2 : 3.7, el: 52 });
  const P = Puck(S, RR - .08, .5); P.g.position.y = S.FY + .304;
  const XL = -HW, XR = HW, px = v => XL + v * (XR - XL);
  const fl = canvasTex(1024, 256), flP = new T.Mesh(new T.PlaneGeometry(2 * HW + 2 * RR, 2 * RR), new T.MeshBasicMaterial({ map: fl.t, transparent: true, toneMapped: false, depthWrite: false }));
  flP.rotation.x = -Math.PI / 2; flP.position.y = S.FY + .006; S.sc.add(flP);
  const st = { on: false, pos: 0, target: 0, moving: 0 }; // pos: actual (0..1), target: knob
  let knob = 0, drag = false, hold = 0, shown = null, vis = -1;
  const xFill = p => (RR + p * 2 * HW) / (2 * HW + 2 * RR) * 1024;
  const draw = () => {
    const g = fl.g, W = 1024, H = 256; g.clearRect(0, 0, W, H);
    if (kind === "switch") { g.textAlign = "center"; g.textBaseline = "middle"; g.font = "500 92px " + FONT;
      const word = (t, x, col, sh) => { g.fillStyle = col; g.shadowColor = sh; for (const b of [40, 14]) { g.shadowBlur = b; g.globalAlpha = .5; g.fillText(t, x, 124); } g.globalAlpha = 1; g.shadowBlur = 5; g.fillText(t, x, 124); };
      if (st.on) word(C.onText || "AN", W * .27, "#ffb46a", "rgba(255,110,20,1)"); else word(C.offText || "AUS", W * .73, "#b9d3ff", "rgba(140,180,255,1)");
      P.text(st.on ? (C.onText || "AN") : (C.offText || "AUS"), "", st.on ? "#ff8a2a" : "#9fc4ff", st.on ? "rgba(255,120,30,.85)" : "rgba(150,190,255,.8)"); }
    else if (kind === "slider") { const p = st.on ? knob : 0, x1 = xFill(p);
      if (p > .005) { const gr = g.createLinearGradient(0, 0, x1, 0); gr.addColorStop(0, "rgba(255,90,10,.15)"); gr.addColorStop(1, "rgba(255,120,30," + (.35 + .6 * p).toFixed(2) + ")"); g.fillStyle = gr; g.shadowColor = "rgba(255,110,20,1)"; g.shadowBlur = 30; g.beginPath(); g.roundRect ? g.roundRect(24, 92, x1 - 24, 72, 36) : g.rect(24, 92, x1 - 24, 72); g.fill(); }
      const v = Math.round(p * 100); P.text(v ? v + "%" : (C.offText || "AUS"), v ? (C.sub || "") : "", v ? "#ffffff" : "#9fc4ff", v ? "rgba(255,255,255,.75)" : "rgba(150,190,255,.8)"); }
    else { const x1 = xFill(vis), day = S.day;
      g.save(); g.beginPath(); g.roundRect ? g.roundRect(18, 84, W - 36, 88, 44) : g.rect(18, 84, W - 36, 88); g.clip();
      const sk = g.createLinearGradient(0, 84, 0, 172); (day ? ["#7fb0e6", "#dcebf9", "#fff1d6"] : ["#0b1430", "#2a4a85", "#b07a4a"]).forEach((c, i) => sk.addColorStop(i / 2, c)); g.fillStyle = sk; g.fillRect(0, 0, x1, H);
      for (let x = x1; x < W; x += 14) { const gr = g.createLinearGradient(x, 0, x + 14, 0); gr.addColorStop(0, day ? "#d9dbdf" : "#6c6f76"); gr.addColorStop(.7, day ? "#aeb1b7" : "#45474d"); gr.addColorStop(1, day ? "#7d8088" : "#2b2c31"); g.fillStyle = gr; g.fillRect(x, 0, 14, H); }
      g.restore(); const v = Math.round(knob * 100);
      P.text(v + "%", st.moving > 0 ? (C.upText || "FÄHRT HOCH") : st.moving < 0 ? (C.downText || "FÄHRT RUNTER") : v ? (C.openText || "OFFEN") : (C.closedText || "ZU"), "#ffffff", "rgba(255,255,255,.75)"); }
    fl.t.needsUpdate = true;
  };
  S.redraw = () => { shown = null; S.kick(); };
  S.update = (dt, now) => {
    const tg = kind === "switch" ? (drag ? knob : st.on ? 1 : 0) : kind === "slider" ? (st.on ? st.target : 0) : st.target;
    if (!drag) knob += (tg - knob) * Math.min(1, dt * 14);
    if (vis < 0) vis = st.pos; const dv = st.pos - vis; if (Math.abs(dv) > 1e-4) vis += Math.sign(dv) * Math.min(Math.abs(dv), Math.max(.18, Math.abs(dv) * 2.5) * dt);
    const pb = P.step(dt, now); P.g.position.x = px(knob); P.g.position.y = S.FY + .304 + P.press; P.spin.rotation.y = -P.g.position.x / P.R;
    const k = [Math.round(knob * 100), st.on, Math.round(vis * 1000), st.moving, S.day].join(); if (k !== shown) { shown = k; draw(); }
    if (kind === "switch") { const lv = st.on ? 1 : .35; S.seams[0].color.set(st.on ? AMB : BLUE); S.seams[0].opacity = .9 * lv; P.glow(st.on ? AMB : BLUE, lv); }
    else if (kind === "slider") { const lv = st.on ? knob : 0; S.seams[0].color.set(AMB); S.seams[0].opacity = .8 * lv; P.glow(AMB, .4 + lv); }
    else { const c = S.day ? 0xfff1d6 : BLUE; S.seams[0].color.set(c); S.seams[0].opacity = .7 * vis; P.glow(c, .3 + .8 * vis); }
    return pb || drag || Math.abs(tg - knob) > 1e-3 || Math.abs(st.pos - vis) > 1e-4;
  };
  let off = 0, grab = false;
  const vAt = e => { const hh = S.hit(e, 0); return hh ? { v: (hh.x - XL) / (XR - XL), h: hh } : null; };
  pointer(host, {
    down: e => { const q = vAt(e); if (!q) return; grab = Math.abs(q.h.x - P.g.position.x) < RR && Math.abs(q.h.z) < RR; if (grab) { const ht = S.hit(e, P.g.position.y + .5); if (ht) P.drop(ht.x, ht.z); } off = grab ? knob - q.v : 0; S.kick(); },
    start: () => { if (kind === "switch" || grab) drag = true; },
    move: e => { if (!drag) return; const q = vAt(e); if (!q) return; knob = clamp(q.v + off); if (kind === "slider") { st.on = true; st.target = knob; } if (kind === "cover") st.target = Math.round(knob * 100) / 100; hold = performance.now() / 1000 + HOLD; S.kick(); },
    end: () => { if (!drag) return; drag = false; hold = performance.now() / 1000 + HOLD;
      if (kind === "switch") { st.on = knob > .5; cb.toggle(st.on); } else if (kind === "slider") { const v = Math.round(knob * 100); if (v <= 0) { st.on = false; cb.toggle(false); } else { st.on = true; st.target = v / 100; cb.value(v); } } else { const v = Math.round(knob * 100); st.target = v / 100; cb.value(v); } S.kick(); },
    tap: e => { hold = performance.now() / 1000 + HOLD; const q = vAt(e);
      if (kind === "switch") { st.on = !st.on; cb.toggle(st.on); }
      else if (kind === "slider") { if (grab || !q) { st.on = !st.on; cb.toggle(st.on); } else { const v = Math.max(1, Math.round(clamp(q.v) * 100)); st.on = true; st.target = v / 100; cb.value(v); } }
      else { if (grab || !q) { cb.toggle(); } else { const v = Math.round(clamp(q.v) * 100); st.target = v / 100; cb.value(v); } }
      S.kick(); },
    cancel: () => { drag = false; }
  });
  host.addEventListener("keydown", e => { hold = performance.now() / 1000 + HOLD;
    if (kind === "switch" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); st.on = !st.on; P.drops.push({ x: 0, y: 0, t: performance.now() / 1000 }); P.pressV -= .9; cb.toggle(st.on); S.kick(); return; }
    let d = 0; if (e.key === "ArrowRight" || e.key === "ArrowUp") d = kind === "cover" ? .1 : .05; else if (e.key === "ArrowLeft" || e.key === "ArrowDown") d = kind === "cover" ? -.1 : -.05; else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (kind === "slider") { st.on = !st.on; cb.toggle(st.on); } else cb.toggle(); S.kick(); return; }
    if (d && kind !== "switch") { e.preventDefault(); const v = Math.round(clamp((kind === "slider" && !st.on ? 0 : st.target) + d) * 100); st.target = v / 100; if (kind === "slider") { st.on = v > 0; v ? cb.value(v) : cb.toggle(false); } else cb.value(v); S.kick(); } });
  return { S, theme: d => { S.theme(d); P.theme(d); shown = null; S.kick(); },
    set(s) { if (drag || performance.now() / 1000 < hold) { if (s.pos != null) st.pos = s.pos; if (s.moving != null) st.moving = s.moving; S.kick(); return; } Object.assign(st, s); S.kick(); },
    destroy: () => S.destroy() };
}

// Row of small pucks for scenes / scripts / buttons
function MachinedButtons(host, C, cb) {
  const n = C.items.length, gap = 1.75, xs = C.items.map((_, i) => (i - (n - 1) / 2) * gap), RH = .6;
  const S = Stage(host, "machined", xs.map(x => p => circ(p, RH, x, .2)), { depth: .4, fitH: 1.2, fitW: Math.max(2.2, (n - 1) * gap / 2 + 1.1), el: 52, lz: 0 });
  const pucks = xs.map((x, i) => { const P = Puck(S, RH - .08, .5); P.g.position.set(x, S.FY + .304, -.2); P.label = S.engrave(1.6, .4, new T.Vector3(x, .004, .74)); P.label.write([[C.items[i].name.toUpperCase(), 150, 180]]); return P; });
  let act = -1, shown = null;
  S.redraw = () => { shown = null; S.kick(); };
  S.update = (dt, now) => {
    let busy = false; const k = [act, S.day].join();
    pucks.forEach((P, i) => { busy = P.step(dt, now) || busy; P.g.position.y = S.FY + .304 + P.press; const on = i === act; P.glow(on ? AMB : BLUE, on ? 1 : .15); if (k !== shown) P.text(C.items[i].icon || String(i + 1), "", on ? "#ff8a2a" : "#c8cad2", on ? "rgba(255,120,30,.85)" : "rgba(255,255,255,.4)"); });
    if (k !== shown) { shown = k; S.seams.forEach((m, i) => { m.color.set(AMB); m.opacity = i === act ? .9 : 0; }); }
    return busy;
  };
  pointer(host, { tap: e => { const h = S.hit(e, 0); if (!h) return; let bi = -1, bd = 1e9; xs.forEach((x, i) => { const d = Math.hypot(h.x - x, h.z + .2); if (d < bd) { bd = d; bi = i; } }); if (bd > RH + .5) return; const ht = S.hit(e, pucks[bi].g.position.y + .5); if (ht) pucks[bi].drop(ht.x, ht.z); act = bi; cb.press(bi); S.kick(); } });
  host.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); act = ((act < 0 ? 0 : act) + k + n) % n; S.kick(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const i = act < 0 ? 0 : act; pucks[i].drops.push({ x: 0, y: 0, t: performance.now() / 1000 }); pucks[i].pressV -= .9; act = i; cb.press(i); S.kick(); } });
  return { S, theme: d => { S.theme(d); pucks.forEach(P => P.theme(d)); shown = null; S.kick(); }, set(s) { if (s.active != null) { act = s.active; S.kick(); } }, destroy: () => S.destroy() };
}

// Venetian blind: position rail with real tilting slats and a second small rail for the slat angle
function MachinedBlind(host, C, cb) {
  const HW = 2.6, RR = .6, ZM = -.42, THW = 1.6, TR = .34, ZT = .9, tilt = !!C.tilt;
  const holes = [p => capsule(p, -HW, HW, RR, -ZM)]; if (tilt) holes.push(p => capsule(p, -THW, THW, TR, -ZT));
  const S = Stage(host, "machined", holes, { depth: .44, fitH: tilt ? 1.75 : 1.15, fitW: 3.7, el: 54, lz: tilt ? .25 : ZM });
  const P = Puck(S, RR - .08, .5); P.g.position.set(0, S.FY + .304, ZM);
  const P2 = tilt ? Puck(S, TR - .05, .34) : null; if (P2) P2.g.position.set(0, S.FY + .2, ZT);
  const XL = -HW, XR = HW, px = v => XL + v * (XR - XL), TL = -THW, TRx = THW;
  // daylight under the slats
  const sky = canvasTex(8, 128); { const g = sky.g, gr = g.createLinearGradient(0, 0, 0, 128); [[0, "#9cc4ee"], [.6, "#e4effa"], [1, "#fff1dc"]].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); sky.t.needsUpdate = true; }
  const skyM = new T.MeshBasicMaterial({ map: sky.t, toneMapped: false }); const skyP = new T.Mesh(new T.PlaneGeometry(2 * HW + 2 * RR - .1, 2 * RR - .1), skyM); skyP.rotation.x = -Math.PI / 2; skyP.position.set(0, S.FY + .006, ZM); S.sc.add(skyP);
  const slatM = new T.MeshPhysicalMaterial({ color: 0xe4e5e8, roughness: .35, metalness: .3, clearcoat: .5, envMapIntensity: 1 });
  const NS = 30, slats = []; for (let i = 0; i < NS; i++) { const m = new T.Mesh(new T.BoxGeometry(.2, .018, 2 * RR - .22), slatM); m.castShadow = m.receiveShadow = true; m.position.set(XL - RR + .12 + i * ((2 * HW + 2 * RR - .24) / (NS - 1)), S.FY + .16, ZM); S.sc.add(m); slats.push(m); }
  const st = { pos: 0, target: 0, tilt: 0, tiltTarget: 0, moving: 0, tiltNA: false }; let knob = 0, tk = 0, vis = -1, vt = -1, drag = 0, hold = 0, shown = null;
  S.redraw = () => { shown = null; S.kick(); };
  S.update = (dt, now) => {
    if (drag !== 1) knob += (st.target - knob) * Math.min(1, dt * 14); if (drag !== 2) tk += (st.tiltTarget - tk) * Math.min(1, dt * 14);
    if (vis < 0) vis = st.pos; if (vt < 0) vt = st.tilt;
    const dv = st.pos - vis; if (Math.abs(dv) > 1e-4) vis += Math.sign(dv) * Math.min(Math.abs(dv), Math.max(.18, Math.abs(dv) * 2.5) * dt);
    const dtl = st.tilt - vt; if (Math.abs(dtl) > 1e-4) vt += Math.sign(dtl) * Math.min(Math.abs(dtl), Math.max(.5, Math.abs(dtl) * 4) * dt);
    let pb = P.step(dt, now); P.g.position.x = px(knob); P.g.position.y = S.FY + .304 + P.press; P.spin.rotation.y = -P.g.position.x / P.R;
    if (P2) { pb = P2.step(dt, now) || pb; P2.g.position.x = TL + tk * (TRx - TL); P2.g.position.y = S.FY + .2 + P2.press; P2.spin.rotation.y = -P2.g.position.x / P2.R; }
    // slats hang right of the actual position; angle from the tilt (closed = steep)
    const edge = px(vis), ang = lerp(1.38, .1, tilt ? vt : 1);
    for (const m of slats) { const hang = m.position.x > edge - .02; m.visible = hang; m.rotation.z = ang; }
    const light = lerp(.35, 1, vis) * (tilt ? lerp(.55, 1, vt) : 1); skyM.color.setScalar(light);
    const c = S.day ? 0xfff1d6 : BLUE; S.seams[0].color.set(c); S.seams[0].opacity = .7 * vis; P.glow(c, .3 + .8 * vis); if (P2) { S.seams[1].color.set(c); S.seams[1].opacity = st.tiltNA ? 0 : .5 * vt; P2.glow(c, st.tiltNA ? 0 : .2 + .6 * vt); }
    const k = [Math.round(knob * 100), Math.round(tk * 100), st.moving, S.day, st.tiltNA].join();
    if (k !== shown) { shown = k; const v = Math.round(knob * 100); P.text(v + "%", st.moving > 0 ? C.upText : st.moving < 0 ? C.downText : v ? C.openText : C.closedText, "#ffffff", "rgba(255,255,255,.75)"); if (P2) { if (st.tiltNA) P2.text("–", C.naText, "#8d8f96", "rgba(0,0,0,0)"); else P2.text(Math.round(tk * 100) + "%", C.tiltText, "#ffffff", "rgba(255,255,255,.7)"); } }
    return pb || drag || Math.abs(st.target - knob) + Math.abs(st.tiltTarget - tk) > 1e-3 || Math.abs(st.pos - vis) + Math.abs(st.tilt - vt) > 1e-4;
  };
  let which = 0, off = 0, grab = false;
  const at = e => { const h = S.hit(e, 0); if (!h) return null; const isT = tilt && h.z > (ZM + ZT) / 2; if (isT && st.tiltNA) return null; return { isT, v: isT ? (h.x - TL) / (TRx - TL) : (h.x - XL) / (XR - XL), h }; };
  const now = () => performance.now() / 1000;
  pointer(host, {
    down: e => { const q = at(e); if (!q) return; which = q.isT ? 2 : 1; const Pk = q.isT ? P2 : P; grab = Math.abs(q.h.x - Pk.g.position.x) < Pk.R + .05; if (grab) Pk.drop(); off = grab ? (q.isT ? tk : knob) - q.v : 0; S.kick(); },
    start: () => { if (grab) drag = which; },
    move: e => { if (!drag) return; const q = at(e); if (!q) return; const v = Math.round(clamp((drag === 2 ? (q.h.x - TL) / (TRx - TL) : (q.h.x - XL) / (XR - XL)) + off) * 100) / 100; if (drag === 1) { knob = v; st.target = v; } else { tk = v; st.tiltTarget = v; } hold = now() + HOLD; S.kick(); },
    end: () => { if (!drag) return; hold = now() + HOLD; if (drag === 1) cb.value(Math.round(st.target * 100)); else cb.tilt(Math.round(st.tiltTarget * 100)); drag = 0; S.kick(); },
    tap: e => { hold = now() + HOLD; const q = at(e); if (!q) return; const v = Math.round(clamp(q.v) * 100);
      if (q.isT) { if (grab) { st.tiltTarget = st.tiltTarget > .5 ? 0 : 1; cb.tilt(Math.round(st.tiltTarget * 100)); } else { st.tiltTarget = v / 100; cb.tilt(v); } }
      else { if (grab) cb.toggle(); else { st.target = v / 100; cb.value(v); } } S.kick(); },
    cancel: () => { drag = 0; }
  });
  host.addEventListener("keydown", e => { let d = 0; if (e.key === "ArrowRight" || e.key === "ArrowUp") d = .1; else if (e.key === "ArrowLeft" || e.key === "ArrowDown") d = -.1;
    if (d) { e.preventDefault(); hold = now() + HOLD; if (e.shiftKey && tilt && !st.tiltNA) { st.tiltTarget = Math.round(clamp(st.tiltTarget + d) * 10) / 10; cb.tilt(Math.round(st.tiltTarget * 100)); } else { st.target = Math.round(clamp(st.target + d) * 10) / 10; cb.value(Math.round(st.target * 100)); } S.kick(); } });
  return { S, theme: d => { S.theme(d); P.theme(d); if (P2) P2.theme(d); slatM.color.set(d ? 0xf0f1f3 : 0xc9cbd0); shown = null; S.kick(); },
    set(s) { if (s.pos != null) st.pos = s.pos; if (s.tilt != null) st.tilt = s.tilt; if (s.moving != null) st.moving = s.moving; if (s.tiltNA != null) st.tiltNA = s.tiltNA; if (!drag && now() >= hold) { if (s.target != null) st.target = s.target; if (s.tilt != null) st.tiltTarget = s.tilt; } S.kick(); },
    destroy: () => S.destroy() };
}
