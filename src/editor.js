// ---------------------------------------------------------------------------
// Visual editor (uses Home Assistant's ha-form)
// ---------------------------------------------------------------------------
const ED = {
  en: { entity: "Entity", entities: "Entities", style: "Style", theme: "Day / night (machined)", name: "Name", height: "Height of the 3D area (px)", step: "Step", on_text: "Text when on", off_text: "Text when off", sub_text: "Text under the value", variant: "Type", shutter: "Roller shutter", blind: "Venetian blind", tilt_entity: "Separate entity for the slat angle (optional)", show_tilt: "Show slat angle slider", compact: "Compact (no title and frame)",
    machined: "Machined", gel: "Gel", auto: "Follow the sun", system: "Follow dark mode", day: "Always day", night: "Always night" },
  de: { entity: "Entität", entities: "Entitäten", style: "Stil", theme: "Tag / Nacht (Machined)", name: "Name", height: "Höhe des 3D-Bereichs (px)", step: "Schrittweite", on_text: "Text wenn an", off_text: "Text wenn aus", sub_text: "Text unter dem Wert", variant: "Art", shutter: "Rollladen", blind: "Jalousie", tilt_entity: "Eigene Entität für den Lamellenwinkel (optional)", show_tilt: "Regler für den Lamellenwinkel anzeigen", compact: "Kompakt (ohne Titel und Rahmen)",
    machined: "Machined (Werkstück)", gel: "Gel (Gelee)", auto: "Folgt der Sonne", system: "Folgt dem Dunkelmodus", day: "Immer Tag", night: "Immer Nacht" }
};
const DOMAINS = {
  "tactile-dial-card": ["climate", "media_player", "number", "input_number"],
  "tactile-switch-card": ["switch", "light", "input_boolean", "fan", "automation", "siren", "humidifier", "media_player"],
  "tactile-slider-card": ["light", "fan"],
  "tactile-cover-card": ["cover"]
};
let formReady = null;
function ensureForm() {
  if (customElements.get("ha-form")) return Promise.resolve();
  if (formReady) return formReady;
  formReady = (async () => { try { const h = await window.loadCardHelpers(); const c = await h.createCardElement({ type: "entities", entities: [] }); if (c && c.constructor.getConfigElement) await c.constructor.getConfigElement(); } catch (e) {} await customElements.whenDefined("ha-form"); })();
  return formReady;
}
class TactileEditor extends HTMLElement {
  setConfig(c) { this._c = Object.assign({}, c); this._render(); }
  set hass(h) { this._h = h; this._render(); }
  l(k) { const lang = (this._h && this._h.language || "en").slice(0, 2); return (ED[lang] || ED.en)[k] || k; }
  schema() {
    const tag = String(this._c.type || "").replace("custom:", ""), sel = o => ({ select: { mode: "dropdown", options: o.map(v => ({ value: v, label: this.l(v) })) } });
    const s = [];
    if (tag === "tactile-buttons-card") { s.push({ name: "name", selector: { text: {} } }, { name: "entities", required: true, selector: { entity: { multiple: true, domain: ["scene", "script", "button", "input_button", "switch", "input_boolean"] } } }); }
    else s.push({ name: "entity", required: true, selector: { entity: { domain: DOMAINS[tag] } } }, { name: "name", selector: { text: {} } });
    s.push({ type: "grid", name: "", schema: [{ name: "style", selector: sel(["machined", "gel"]) }, { name: "theme", selector: sel(["auto", "system", "day", "night"]) }] });
    const extra = [{ name: "height", selector: { number: { min: 120, max: 600, step: 10, mode: "box" } } }, { name: "compact", selector: { boolean: {} } }];
    if (tag === "tactile-dial-card") extra.push({ name: "step", selector: { number: { min: .1, max: 10, step: .1, mode: "box" } } });
    if (tag === "tactile-switch-card") extra.push({ name: "on_text", selector: { text: {} } }, { name: "off_text", selector: { text: {} } });
    if (tag === "tactile-slider-card") extra.push({ name: "sub_text", selector: { text: {} } });
    if (tag === "tactile-cover-card") extra.push({ name: "variant", selector: sel(["shutter", "blind"]) });
    if (tag === "tactile-cover-card") { s.push({ name: "show_tilt", selector: { boolean: {} } }); if (this._c.show_tilt !== false) s.push({ name: "tilt_entity", selector: { entity: { domain: ["cover", "number", "input_number"] } } }); }
    s.push({ type: "grid", name: "", schema: extra });
    return s;
  }
  async _render() {
    if (!this._h || !this._c) return;
    await ensureForm();
    if (!this._f) {
      this._f = document.createElement("ha-form"); this.appendChild(this._f);
      this._f.addEventListener("value-changed", e => {
        const v = Object.assign({}, this._c, e.detail.value);
        for (const k of Object.keys(v)) if (v[k] === "" || v[k] == null) delete v[k];
        if (v.show_tilt === true) delete v.show_tilt; if (v.show_tilt === false) delete v.tilt_entity;
        if (Array.isArray(v.entities)) { const old = new Map((this._c.entities || []).map(x => typeof x === "string" ? [x, x] : [x.entity, x])); v.entities = v.entities.map(id => old.get(id) || id); }
        this._c = v; this._render(); this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: v }, bubbles: true, composed: true }));
      });
    }
    const data = Object.assign({ style: "machined", theme: "auto" }, String(this._c.type || "").endsWith("tactile-cover-card") ? { show_tilt: true } : {}, this._c);
    if (Array.isArray(data.entities)) data.entities = data.entities.map(x => typeof x === "string" ? x : x.entity);
    this._f.hass = this._h; this._f.data = data; this._f.schema = this.schema(); this._f.computeLabel = sc => this.l(sc.name);
  }
}
if (!customElements.get("tactile-controls-editor")) customElements.define("tactile-controls-editor", TactileEditor);
