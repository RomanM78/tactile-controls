// ---------------------------------------------------------------------------
// Lovelace cards
// ---------------------------------------------------------------------------
const I18N = {
  en: { off: "OFF", on: "ON", heating: "HEATING", cooling: "COOLING", idle: "IDLE", volume: "VOLUME", bright: "BRIGHT", open: "OPEN", closed: "CLOSED", up: "OPENING", down: "CLOSING", unavailable: "unavailable", s_off: "off", s_on: "on", s_open: "% open", s_closed: "closed", s_opening: "opening", s_closing: "closing", s_vol: "Volume ", s_heat: "heating", s_cool: "cooling", s_idle: "idle", nogl: "3D is not available in this browser", slats: "SLATS", s_slats: "slats", na_short: "N/A" },
  de: { off: "AUS", on: "AN", heating: "HEIZT", cooling: "KÜHLT", idle: "BEREIT", volume: "LAUTSTÄRKE", bright: "HELL", open: "OFFEN", closed: "ZU", up: "FÄHRT HOCH", down: "FÄHRT RUNTER", unavailable: "nicht verfügbar", s_off: "aus", s_on: "an", s_open: " % offen", s_closed: "geschlossen", s_opening: "fährt hoch", s_closing: "fährt runter", s_vol: "Lautstärke ", s_heat: "heizt", s_cool: "kühlt", s_idle: "bereit", nogl: "3D ist in diesem Browser nicht verfügbar", slats: "LAMELLEN", s_slats: "Lamellen", na_short: "NICHT DA" }
};
const CSS = `
:host { display: block; }
ha-card { overflow: hidden; padding: 14px 16px 16px; border: 0; transition: background .6s, color .6s; }
ha-card.machined { --slab: #2b2c31; --slab2: #25262a; --rim: rgba(255,255,255,.07); --deep: rgba(0,0,0,.55); --ink: #e9e6e0; --mut: #8d8f96; --acc: #ff7a1a;
  background: linear-gradient(180deg, rgba(255,255,255,.05), transparent 35%), radial-gradient(120% 90% at 20% 0%, #34353a 0%, var(--slab) 45%, var(--slab2) 100%); color: var(--ink); box-shadow: 0 1px 0 var(--rim) inset, 0 10px 30px -18px rgba(0,0,0,.7); }
ha-card.machined.day { --slab: #d9dbdf; --slab2: #c9ccd1; --rim: rgba(255,255,255,.75); --deep: rgba(60,64,72,.38); --ink: #2b2d33; --mut: #6e717a;
  background: linear-gradient(180deg, rgba(255,255,255,.45), transparent 35%), radial-gradient(120% 90% at 20% 0%, #eceef1 0%, var(--slab) 45%, var(--slab2) 100%); }
ha-card.gel { --ink: #55575e; --mut: #7d7f86; --acc: #e2620f; background: linear-gradient(170deg, rgba(255,255,255,.7), rgba(255,255,255,0) 38%), linear-gradient(160deg, #eeeef1, #dcdce0); color: var(--ink);
  box-shadow: -6px -6px 14px rgba(255,255,255,.9), 8px 10px 22px rgba(92,94,104,.28); }
.hd { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin: 0 2px 10px; cursor: pointer; }
.nm { font-size: 14.5px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.st { font: 500 15px "Tactile Oswald", Oswald, "Arial Narrow", sans-serif; letter-spacing: .03em; color: var(--acc); white-space: nowrap; }
.st.off { color: var(--mut); }
.stage { position: relative; border-radius: 16px; overflow: hidden; touch-action: none; cursor: grab; outline: none; }
.machined .stage { background: var(--slab2); box-shadow: inset 0 0 0 1px rgba(0,0,0,.35), 0 1px 0 var(--rim); }
.gel .stage { border-radius: 20px; background: #d5d5da; box-shadow: inset 2px 3px 8px rgba(92,94,104,.28), inset -2px -2px 6px rgba(255,255,255,.9); }
.stage:focus-visible { box-shadow: 0 0 0 2px var(--acc); }
ha-card.compact { padding: 0; background: none !important; box-shadow: none !important; border-radius: 0; }
ha-card.compact .hd { display: none; }
.na { position: absolute; inset: 0; display: grid; place-items: center; font-size: 13px; color: var(--mut); background: rgba(0,0,0,.25); }
.gel .na { background: rgba(255,255,255,.5); }
`;

class TactileBase extends HTMLElement {
  static get kind() { return "base"; }
  setConfig(c) {
    if (!c) throw new Error("Invalid configuration");
    this.check(c);
    const style = c.style === "gel" ? "gel" : "machined";
    const rebuild = this._c && (this._c.style !== c.style || JSON.stringify(this._c) !== JSON.stringify(c));
    this._c = Object.assign({}, c, { style });
    if (rebuild) this._teardown();
    if (this._root) this._build();
  }
  check(c) { if (!c.entity) throw new Error("entity is required"); }
  set hass(h) { this._h = h; if (!this._root) this._init(); if (!this._ctl && this.isConnected) this._build(); this._sync(); }
  get hass() { return this._h; }
  t(k) { const l = (this._h && this._h.language || "en").slice(0, 2); return (I18N[l] || I18N.en)[k]; }
  _init() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `<style>${CSS}</style><ha-card><div class="hd"><span class="nm"></span><small class="st"></small></div><div class="stage" tabindex="0"></div></ha-card>`;
    this._card = this._root.querySelector("ha-card"); this._stage = this._root.querySelector(".stage");
    this._root.querySelector(".hd").addEventListener("click", () => { const id = this._c.entity || (this._c.entities && this.items()[0].entity); if (id) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true })); });
  }
  // Cards are often moved around (edit mode, stacks, custom layouts): keep the 3D scene for a moment
  connectedCallback() { clearTimeout(this._td); if (this._ctl) { this._ctl.S.fit(); this._ctl.S.kick(); return; } if (this._root && this._h) { this._build(); this._sync(); } }
  disconnectedCallback() { clearTimeout(this._td); this._td = setTimeout(() => { if (!this.isConnected) this._teardown(); }, 3000); }
  _teardown() { if (this._ctl) { this._ctl.destroy(); this._ctl = null; } this._lastDay = undefined; }
  _build() {
    if (this._ctl || !this._c || !this._h) return;
    const c = this._c; this._card.className = c.style + (c.compact ? " compact" : "");
    this._stage.style.height = (c.height || this.defaultHeight()) + "px";
    this._stage.setAttribute("role", this.role()); this._stage.setAttribute("aria-label", this.title());
    try { renderer(); } catch (e) { this._stage.textContent = this.t("nogl"); return; }
    this._ctl = this.create(this._stage, c.style);
    this._sync();
  }
  _day() { const th = this._c.theme || "auto"; if (th === "day") return true; if (th === "night") return false; if (th === "system") return !(this._h.themes && this._h.themes.darkMode); const ht = this._h.themes; if (ht && /^Tactile Machined/.test(ht.theme || "")) return !ht.darkMode; const s = this._h && this._h.states["sun.sun"]; return s ? s.state === "above_horizon" : false; }
  state() { return this._h && this._h.states[this._c.entity]; }
  title() { const s = this.state(); return this._c.name || (s && s.attributes.friendly_name) || this._c.entity || ""; }
  call(domain, service, data) { return this._h.callService(domain, service, data).catch(e => console.error("[tactile-controls]", e)); }
  _sync() {
    if (!this._root || !this._h) return;
    this._root.querySelector(".nm").textContent = this.title();
    if (this._c.style === "machined") { const d = this._day(); this._card.classList.toggle("day", d); if (this._ctl && this._lastDay !== d) { this._lastDay = d; this._ctl.theme(d); } }
    const s = this.state(), na = this._c.entity && (!s || s.state === "unavailable" || s.state === "unknown");
    let ov = this._root.querySelector(".na"); if (na && !ov) { ov = document.createElement("div"); ov.className = "na"; ov.textContent = this.t("unavailable"); this._stage.appendChild(ov); } else if (!na && ov) ov.remove();
    if (na || !this._ctl) { this._root.querySelector(".st").textContent = na ? this.t("unavailable") : ""; return; }
    const r = this.read(); this._ctl.set(r.set); const st = this._root.querySelector(".st"); st.textContent = r.text; st.classList.toggle("off", !!r.dim);
  }
  getCardSize() { return Math.ceil(((this._c && this._c.height) || this.defaultHeight()) / 50) + 1; }
  static getConfigElement() { return document.createElement("tactile-controls-editor"); }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: this.getCardSize(), min_rows: 3 }; }
}

const f1 = v => v == null ? "--" : (Math.round(v * 2) / 2).toFixed(1);
const fmtNum = (v, step, lang) => { const d = step < 1 ? (String(step).split(".")[1] || "").length : 0; return Number(v).toLocaleString(lang || "en", { minimumFractionDigits: d, maximumFractionDigits: d }); };

class TactileDialCard extends TactileBase {
  defaultHeight() { return 300; }
  role() { return "slider"; }
  dom() { return this._c.entity.split(".")[0]; }
  cfg() {
    const s = this.state(), a = (s && s.attributes) || {}, d = this.dom(), lang = this._h.language;
    if (d === "climate") { const step = this._c.step || a.target_temp_step || (a.temperature_unit === "°F" ? 1 : .5); return { lo: a.min_temp != null ? a.min_temp : 7, hi: a.max_temp != null ? a.max_temp : 35, step, heat: true, fmt: v => fmtNum(v, step, lang) + "°", sub: st => st.active ? this.t(a.hvac_action === "cooling" ? "cooling" : "heating") : this.t("idle") }; }
    if (d === "media_player") { const step = this._c.step || 1; return { lo: 0, hi: 100, step, tick: 5, big: 25, fmt: v => String(Math.round(v)), sub: () => this.t("volume") }; }
    const step = this._c.step || a.step || 1; return { noToggle: true, lo: a.min != null ? a.min : 0, hi: a.max != null ? a.max : 100, step, fmt: v => fmtNum(v, step, lang) + (a.unit_of_measurement ? " " + a.unit_of_measurement : ""), sub: () => "" };
  }
  create(host, style) {
    const C = Object.assign(this.cfg(), { offText: this._c.off_text || this.t("off") }), d = this.dom(), id = this._c.entity;
    const cb = {
      turn: v => { if (d === "climate") this.call("climate", "set_temperature", { entity_id: id, temperature: v }); else if (d === "media_player") this.call("media_player", "volume_set", { entity_id: id, volume_level: Math.round(v) / 100 }); else this.call(d, "set_value", { entity_id: id, value: v }); },
      toggle: on => { if (d === "climate" || d === "media_player") this.call(d, on ? "turn_on" : "turn_off", { entity_id: id }); }
    };
    return style === "gel" ? GelDial(host, C, cb) : MachinedDial(host, C, cb);
  }
  read() {
    const s = this.state(), a = s.attributes, d = this.dom(), C = this.cfg(), lang = this._h.language;
    if (d === "climate") { const on = s.state !== "off", act = a.hvac_action === "heating" || a.hvac_action === "cooling", v = typeof a.temperature === "number" ? a.temperature : (C.lo + C.hi) / 2;
      return { set: { on, value: v, active: act, lo: C.lo, hi: C.hi }, text: on ? C.fmt(v) + " · " + this.t(a.hvac_action === "cooling" ? "s_cool" : act ? "s_heat" : "s_idle") : this.t("s_off"), dim: !on }; }
    if (d === "media_player") { const on = !["off", "standby", "unavailable"].includes(s.state), v = Math.round((a.volume_level || 0) * 100);
      return { set: { on, value: v, active: s.state === "playing" }, text: on ? this.t("s_vol") + v : this.t("s_off"), dim: !on }; }
    const v = parseFloat(s.state); return { set: { on: true, value: isFinite(v) ? v : C.lo, active: true, lo: C.lo, hi: C.hi }, text: isFinite(v) ? C.fmt(v) : s.state };
  }
  static getStubConfig(h) { const id = Object.keys(h.states).find(e => e.startsWith("climate.")) || Object.keys(h.states).find(e => e.startsWith("media_player.")) || "climate.example"; return { entity: id, style: "machined" }; }
}

class TactileSwitchCard extends TactileBase {
  defaultHeight() { return 160; }
  role() { return "switch"; }
  create(host, style) {
    const C = { onText: this._c.on_text || this.t("on"), offText: this._c.off_text || this.t("off") }, id = this._c.entity;
    const cb = { toggle: on => this.call("homeassistant", on ? "turn_on" : "turn_off", { entity_id: id }) };
    return style === "gel" ? GelSwitch(host, C, cb) : MachinedRail(host, "switch", C, cb);
  }
  read() { const s = this.state(), on = ["on", "open", "playing", "home", "unlocked"].includes(s.state); this._stage.setAttribute("aria-checked", String(on)); return { set: { on }, text: on ? this.t("s_on") : this.t("s_off"), dim: !on }; }
  static getStubConfig(h) { return { entity: Object.keys(h.states).find(e => /^(switch|light|input_boolean)\./.test(e)) || "switch.example", style: "machined" }; }
}

class TactileSliderCard extends TactileBase {
  defaultHeight() { return 170; }
  role() { return "slider"; }
  create(host, style) {
    const C = { sub: this._c.sub_text || this.t("bright"), offText: this._c.off_text || this.t("off") }, id = this._c.entity, d = id.split(".")[0];
    const cb = { value: v => { if (d === "fan") this.call("fan", "set_percentage", { entity_id: id, percentage: v }); else this.call("light", "turn_on", { entity_id: id, brightness_pct: v }); },
      toggle: on => this.call(d === "fan" ? "fan" : "light", on ? "turn_on" : "turn_off", { entity_id: id }) };
    return style === "gel" ? GelSlider(host, C, cb) : MachinedRail(host, "slider", C, cb);
  }
  read() { const s = this.state(), a = s.attributes, on = s.state === "on", d = this._c.entity.split(".")[0];
    const p = d === "fan" ? (a.percentage || 0) : (a.brightness != null ? Math.round(a.brightness / 2.55) : on ? 100 : 0);
    this._stage.setAttribute("aria-valuenow", on ? p : 0);
    return { set: { on, target: Math.max(.01, p / 100) }, text: on ? p + " %" : this.t("s_off"), dim: !on }; }
  static getStubConfig(h) { return { entity: Object.keys(h.states).find(e => e.startsWith("light.")) || "light.example", style: "machined" }; }
}

class TactileCoverCard extends TactileBase {
  variant() { const v = this._c.variant; if (v === "blind" || v === "shutter") return v; return this.hasTilt() ? "blind" : "shutter"; }
  defaultHeight() { return this.variant() === "blind" && this.hasTilt() ? 240 : 190; }
  hasTilt() { if (this._c.show_tilt === false) return false; if (this._c.tilt_entity) return true; const s = this.state(); return !!(s && (s.attributes.supported_features & 128)); }
  // Slat angle 0..100 from the main cover or from a separate tilt entity (cover, number, input_number)
  tiltState() {
    const id = this._c.tilt_entity;
    if (!id) { const a = this.state().attributes; return typeof a.current_tilt_position === "number" ? a.current_tilt_position : null; }
    const t = this._h.states[id]; if (!t || t.state === "unavailable" || t.state === "unknown") return null; const a = t.attributes, d = id.split(".")[0];
    if (d === "cover") return typeof a.current_tilt_position === "number" ? a.current_tilt_position : typeof a.current_position === "number" ? a.current_position : (t.state === "closed" ? 0 : 100);
    const v = parseFloat(t.state), lo = a.min != null ? a.min : 0, hi = a.max != null ? a.max : 100; return isFinite(v) && hi > lo ? Math.round((v - lo) / (hi - lo) * 100) : null;
  }
  setTilt(v) {
    const id = this._c.tilt_entity;
    if (!id) return this.call("cover", "set_cover_tilt_position", { entity_id: this._c.entity, tilt_position: v });
    const t = this._h.states[id], d = id.split(".")[0];
    if (d === "cover") { if (t && (t.attributes.supported_features & 128)) return this.call("cover", "set_cover_tilt_position", { entity_id: id, tilt_position: v }); return this.call("cover", "set_cover_position", { entity_id: id, position: v }); }
    const a = (t && t.attributes) || {}, lo = a.min != null ? a.min : 0, hi = a.max != null ? a.max : 100, step = a.step || 1;
    return this.call(d, "set_value", { entity_id: id, value: Math.round((lo + v / 100 * (hi - lo)) / step) * step });
  }
  role() { return "slider"; }
  create(host, style) {
    const C = { openText: this.t("open"), closedText: this.t("closed"), upText: this.t("up"), downText: this.t("down"), tiltText: this.t("slats"), naText: this.t("na_short"), tilt: this.hasTilt() }, id = this._c.entity;
    const cb = { value: v => { const s = this.state(); if (s && (s.attributes.supported_features & 4)) this.call("cover", "set_cover_position", { entity_id: id, position: v }); else this.call("cover", v >= 50 ? "open_cover" : "close_cover", { entity_id: id }); },
      tilt: v => this.setTilt(v),
      toggle: () => this.call("cover", "toggle", { entity_id: id }) };
    if (this.variant() === "blind") return style === "gel" ? GelBlind(host, C, cb) : MachinedBlind(host, C, cb);
    return style === "gel" ? GelCover(host, C, cb) : MachinedRail(host, "cover", C, cb);
  }
  read() { const s = this.state(), a = s.attributes, p = typeof a.current_position === "number" ? a.current_position : (s.state === "closed" ? 0 : 100), mv = s.state === "opening" ? 1 : s.state === "closing" ? -1 : 0;
    const tl = this.tiltState();
    this._stage.setAttribute("aria-valuenow", p);
    const set = { pos: p / 100, target: p / 100, moving: mv, tiltNA: this.hasTilt() && !!this._c.tilt_entity && tl == null }; if (tl != null) set.tilt = tl / 100;
    if (set.tiltNA && !this._warned) { this._warned = true; console.warn(`[tactile-controls] tilt_entity ${this._c.tilt_entity} is missing or unavailable`); }
    if (!set.tiltNA) this._warned = false;
    return { set, text: mv > 0 ? this.t("s_opening") : mv < 0 ? this.t("s_closing") : (p ? p + this.t("s_open") : this.t("s_closed")) + (this.variant() === "blind" && this.hasTilt() ? " · " + this.t("s_slats") + " " + (tl != null ? tl + " %" : "–") : ""), dim: !p && !mv }; }
  static getStubConfig(h) { return { entity: Object.keys(h.states).find(e => e.startsWith("cover.")) || "cover.example", style: "machined" }; }
}

class TactileButtonsCard extends TactileBase {
  check(c) { if (!Array.isArray(c.entities) || !c.entities.length) throw new Error("entities (list) is required"); if (c.entities.length > 5) throw new Error("at most 5 entities"); }
  defaultHeight() { return 190; }
  role() { return "radiogroup"; }
  items() { return this._c.entities.map(e => typeof e === "string" ? { entity: e } : e); }
  title() { return this._c.name || ""; }
  state() { return null; }
  create(host, style) {
    const its = this.items().map(it => { const s = this._h.states[it.entity]; return { entity: it.entity, name: it.name || (s && s.attributes.friendly_name) || it.entity.split(".")[1], icon: it.label }; });
    const C = { items: its }, cb = { press: i => { const id = its[i].entity, d = id.split(".")[0]; this._local = { i, t: Date.now() };
      if (d === "scene" || d === "script") this.call(d, "turn_on", { entity_id: id }); else if (d === "button" || d === "input_button") this.call(d, "press", { entity_id: id }); else this.call("homeassistant", "toggle", { entity_id: id }); } };
    return style === "gel" ? GelButtons(host, C, cb) : MachinedButtons(host, C, cb);
  }
  read() {
    const its = this.items(); let best = -1, bt = 0;
    its.forEach((it, i) => { const s = this._h.states[it.entity]; if (!s) return; const d = it.entity.split(".")[0]; let t = 0;
      if (d === "scene" || d === "button" || d === "input_button") { t = Date.parse(s.state) || 0; } else if (s.state === "on") t = Date.parse(s.last_changed) || 1;
      if (t > bt) { bt = t; best = i; } });
    if (this._local && this._local.t > bt) best = this._local.i;
    const nm = best >= 0 ? (its[best].name || (this._h.states[its[best].entity] || { attributes: {} }).attributes.friendly_name || "") : "";
    return { set: { active: best }, text: nm };
  }
  _sync() { super._sync(); }
  static getStubConfig(h) { return { entities: Object.keys(h.states).filter(e => e.startsWith("scene.")).slice(0, 3), style: "gel" }; }
}

const CARDS = [
  ["tactile-dial-card", TactileDialCard, "Tactile Dial", "Rotary dial for thermostats, volume and number entities"],
  ["tactile-switch-card", TactileSwitchCard, "Tactile Switch", "Sliding switch for anything that can be turned on and off"],
  ["tactile-slider-card", TactileSliderCard, "Tactile Slider", "Brightness slider for lights and fans"],
  ["tactile-cover-card", TactileCoverCard, "Tactile Cover", "Position control for blinds, shutters and covers"],
  ["tactile-buttons-card", TactileButtonsCard, "Tactile Buttons", "Up to five buttons for scenes, scripts and buttons"]
];
for (const [tag, cls, name, desc] of CARDS) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
  window.customCards = window.customCards || [];
  if (!window.customCards.some(c => c.type === tag)) window.customCards.push({ type: tag, name, description: desc + " (styles: machined, gel)", preview: true, documentationURL: "https://github.com/RomanM78/tactile-controls" });
}
console.info(`%c TACTILE-CONTROLS %c ${VERSION} `, "color:#fff;background:#ff6a12;font-weight:700", "color:#ff6a12;background:#222");
