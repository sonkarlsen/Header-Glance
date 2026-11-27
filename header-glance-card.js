/* Header Glance Card
 * A calm header for a Home Assistant dashboard: a greeting, the date, the
 * weather, and a short sentence with live values ("chips") from your home.
 *
 *   type: custom:header-glance-card
 *   weather_entity: weather.home
 *   content: "{{person.anna}} is home and the front door is {{lock.front_door}}."
 *   chips:
 *     lock.front_door:
 *       tap_action: { action: more-info }
 *
 * Colours, fonts and surfaces come from the active Home Assistant theme.
 * Language, date and number formats follow the user's Home Assistant profile.
 * Also reads configurations of the older mysmart-prose-card ({{button:id}}).
 */
(() => {
  "use strict";
  const TAG = "header-glance-card";
  const EDITOR_TAG = "header-glance-card-editor";
  const VERSION = "1.0.0";
  if (customElements.get(TAG)) return;

  /* ------------------------------------------------------------------ text */
  const TEXT = {
    en: {
      morning: "Good morning", forenoon: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good night",
      greetName: "{greet}, {name}", userChip: "Name", high: "{h}° / {l}°", weatherAria: "Weather: {cond}, {temp}. Open the forecast",
      unavailable: "unavailable", templateError: "template error", loading: "…",
      cardName: "Header Glance", cardDesc: "A greeting with the date, the weather and a sentence with live values from your home.",
      // editor
      secHeader: "Header", greeting: "Greeting by time of day", greetingHint: "“Good afternoon, {name}” – the name of the signed-in user.",
      showDate: "Show the date above the greeting", title: "Own title (optional)", titlePh: "Leave empty to use the greeting",
      weather: "Weather (optional)", noWeather: "No weather", weatherTap: "Tap on the weather",
      secText: "Text", textHint: "Type @ to insert an entity as a chip.", insert: "+ Insert entity", insertName: "+ Name",
      search: "Search for an entity …", noMatch: "No matching entities", secChips: "Chips in the text ({n})", noChips: "No chips yet. Type @ in the text.",
      shows: "Shows", showState: "State", showAttr: "Attribute", showTpl: "Own template", attribute: "Attribute",
      template: "Jinja template", tplHint: "For example {{ states('sensor.x') | int }} people", prefix: "Text before", suffix: "Text after",
      colour: "Colour", colAuto: "Automatic (by state)", tap: "On tap", hold: "On hold", remove: "Remove from the text",
      actMore: "Show details", actNav: "Go to…", actToggle: "Toggle", actNone: "Nothing", navPath: "Path or #pop-up",
      secLook: "Appearance", showBg: "Show card background", showBorder: "Show card border",
      migrated: "This card used the older button format. It has been converted; save to keep it.",
    },
    nb: {
      morning: "God morgen", forenoon: "God formiddag", afternoon: "God ettermiddag", evening: "God kveld", night: "God natt",
      greetName: "{greet}, {name}", userChip: "Navn", high: "{h}° / {l}°", weatherAria: "Været: {cond}, {temp}. Åpne værmeldingen",
      unavailable: "utilgjengelig", templateError: "malfeil", loading: "…",
      cardName: "Header Glance", cardDesc: "En hilsen med dato, vær og en setning med verdier fra hjemmet ditt.",
      secHeader: "Overskrift", greeting: "Hilsen etter tid på døgnet", greetingHint: "«God ettermiddag, {name}» – navnet til den som er logget inn.",
      showDate: "Vis dato over hilsenen", title: "Egen tittel (valgfritt)", titlePh: "La stå tomt for å bruke hilsenen",
      weather: "Vær (valgfritt)", noWeather: "Ingen værvisning", weatherTap: "Trykk på været",
      secText: "Tekst", textHint: "Skriv @ for å sette inn en entitet som brikke.", insert: "+ Sett inn entitet", insertName: "+ Navn",
      search: "Søk etter entitet …", noMatch: "Ingen entiteter passer", secChips: "Brikker i teksten ({n})", noChips: "Ingen brikker ennå. Skriv @ i teksten.",
      shows: "Viser", showState: "Tilstand", showAttr: "Attributt", showTpl: "Egen mal", attribute: "Attributt",
      template: "Jinja-mal", tplHint: "For eksempel {{ states('sensor.x') | int }} personer", prefix: "Tekst foran", suffix: "Tekst etter",
      colour: "Farge", colAuto: "Automatisk (etter tilstand)", tap: "Ved trykk", hold: "Ved langt trykk", remove: "Fjern fra teksten",
      actMore: "Vis detaljer", actNav: "Gå til…", actToggle: "Slå av/på", actNone: "Ingenting", navPath: "Sti eller #pop-up",
      secLook: "Utseende", showBg: "Vis bakgrunn på kortet", showBorder: "Vis kantlinje på kortet",
      migrated: "Kortet brukte det eldre knappeformatet. Det er gjort om; lagre for å beholde det.",
    },
  };
  let LANG = "en", LOCALE = "en";
  const pickLang = (hass) => {
    const l = String(hass?.locale?.language || hass?.language || document.documentElement.lang || navigator.language || "en").toLowerCase();
    LANG = /^(nb|no|nn)\b/.test(l) ? "nb" : "en";
    LOCALE = LANG === "nb" ? "nb-NO" : l;
  };
  const t = (key, vars = {}) => String(TEXT[LANG][key] ?? TEXT.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

  /* --------------------------------------------------------------- helpers */
  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const ENTITY_RE = /^[a-z_]+\.[a-z0-9_]+$/;
  // {{user}}, {{button:id}} (old format), {{domain.object_id}} and [[ jinja ]]
  const TOKEN_RE = /\{\{\s*(user|button:[\w-]+|[a-z_]+\.[a-z0-9_]+)\s*\}\}|\[\[([\s\S]+?)\]\]/g;
  const parseContent = (content) => {
    const out = [];
    const s = String(content ?? "");
    let last = 0, m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(s))) {
      if (m.index > last) out.push({ type: "text", text: s.slice(last, m.index) });
      if (m[2] !== undefined) out.push({ type: "jinja", template: m[2].trim() });
      else if (m[1] === "user") out.push({ type: "user" });
      else if (m[1].startsWith("button:")) out.push({ type: "button", id: m[1].slice(7) });
      else out.push({ type: "entity", entity: m[1] });
      last = TOKEN_RE.lastIndex;
    }
    if (last < s.length) out.push({ type: "text", text: s.slice(last) });
    return out;
  };
  // Key-order independent fingerprint of a configuration, without empty or unused chip settings.
  const sortKeys = (_k, v) => (isObj(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);
  const canonical = (config) => {
    const c = clone(config) || {};
    const used = new Set(parseContent(c.content).filter((x) => x.type === "entity").map((x) => x.entity));
    if (isObj(c.chips)) for (const k of Object.keys(c.chips)) if (!used.has(k) || !isObj(c.chips[k]) || !Object.keys(c.chips[k]).length) delete c.chips[k];
    if (!isObj(c.chips) || !Object.keys(c.chips).length) delete c.chips;
    return JSON.stringify(c, sortKeys);
  };
  const firstName = (hass) => String(hass?.user?.name || "").trim().split(/\s+/)[0] || "";

  // Turns an older mysmart-prose-card configuration into this card's format.
  // Buttons with an entity become chips; {{button:id}} becomes {{entity}}.
  const LEGACY_KEYS = ["buttons", "header", "header_icon", "accent", "compact", "padding", "button_spacing",
    "glass_opacity", "blur", "corner_radius", "card_style"];
  const normalize = (raw) => {
    const config = clone(raw) || {};
    let migrated = false;
    if (Array.isArray(config.buttons)) {
      migrated = true;
      config.chips = isObj(config.chips) ? config.chips : {};
      const keep = [];
      let content = String(config.content ?? "");
      for (const b of config.buttons) {
        if (!isObj(b) || !b.id) continue;
        if (!b.entity || !ENTITY_RE.test(b.entity)) { keep.push(b); continue; }
        content = content.split(`{{button:${b.id}}}`).join(`{{${b.entity}}}`);
        const opts = {};
        if (b.template) { opts.display = "template"; opts.template = b.template; }
        else if (b.attribute) { opts.display = "attribute"; opts.attribute = b.attribute; }
        if (b.prefix) opts.prefix = b.prefix;
        const after = [b.unit, b.name, b.suffix].filter(Boolean).join(" ");
        if (after) opts.suffix = after;
        if (b.icon) opts.icon = b.icon;
        if (b.accent && b.accent !== "auto") opts.color = b.accent;
        for (const k of ["tap_action", "hold_action", "double_tap_action"]) if (isObj(b[k])) opts[k] = b[k];
        config.chips[b.entity] = { ...(config.chips[b.entity] || {}), ...opts };
      }
      config.content = content;
      if (keep.length) config.buttons = keep; else delete config.buttons;
    }
    if (config.header != null && config.title == null) { config.title = config.header; migrated = true; }
    for (const k of LEGACY_KEYS) if (k !== "buttons" && k in config) { delete config[k]; migrated = true; }
    if (!isObj(config.chips)) config.chips = {};
    if (config.content == null) config.content = "";
    return { config, migrated };
  };

  /* ---------------------------------------------------------------- colours */
  const NAMED = new Set(["red", "pink", "purple", "deep-purple", "indigo", "blue", "light-blue", "cyan", "teal", "green",
    "light-green", "lime", "yellow", "amber", "orange", "deep-orange", "brown", "grey", "blue-grey", "black", "white"]);
  const ALERT_CLASSES = new Set(["door", "window", "opening", "garage_door", "lock", "problem", "safety", "smoke",
    "moisture", "gas", "carbon_monoxide", "tamper", "heat", "cold", "battery", "vibration", "sound"]);
  const chipColour = (stateObj, opts) => {
    const c = String(opts?.color || "").trim();
    if (c && c !== "auto") return NAMED.has(c) ? `var(--${c}-color)` : c;
    if (!stateObj) return "var(--state-unavailable-color, #9e9e9e)";
    const [domain] = stateObj.entity_id.split(".");
    const s = stateObj.state;
    if (s === "unavailable" || s === "unknown") return "var(--state-unavailable-color, #9e9e9e)";
    const dc = stateObj.attributes?.device_class;
    switch (domain) {
      case "lock":
        if (s === "locked") return "var(--state-lock-locked-color, var(--green-color, #4caf50))";
        if (s === "locking" || s === "unlocking" || s === "opening") return "var(--state-lock-locking-color, var(--orange-color, #ff9800))";
        return "var(--state-lock-unlocked-color, var(--red-color, #f44336))";
      case "light": case "switch": case "fan": case "input_boolean":
        return s === "on" ? `var(--state-${domain}-active-color, var(--state-active-color, #ffc107))` : "var(--primary-color)";
      case "person": case "device_tracker":
        return s === "home" ? `var(--state-${domain}-home-color, var(--green-color, #4caf50))` : "var(--primary-color)";
      case "binary_sensor":
        if (s === "on" && ALERT_CLASSES.has(dc)) return `var(--state-binary_sensor-${dc}-on-color, var(--red-color, #f44336))`;
        if (s === "on") return "var(--state-binary_sensor-active-color, var(--amber-color, #ffc107))";
        return ALERT_CLASSES.has(dc) ? `var(--state-binary_sensor-${dc}-off-color, var(--green-color, #4caf50))` : "var(--primary-color)";
      case "alarm_control_panel":
        if (s === "triggered") return "var(--state-alarm_control_panel-triggered-color, var(--red-color, #f44336))";
        return s.startsWith("armed") ? "var(--green-color, #4caf50)" : "var(--primary-color)";
      default:
        return "var(--primary-color)";
    }
  };

  /* ---------------------------------------------------------------- weather */
  const WX = {
    sun: '<circle cx="12" cy="12" r="4.2" stroke="var(--hg-sun)"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5" stroke="var(--hg-sun)"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" stroke="var(--hg-muted)"/>',
    partly: '<circle cx="9" cy="9" r="3.2" stroke="var(--hg-sun)"/><path d="M9 2.5v1.3M3.6 4.6l.9.9M2.5 9h1.3M14.4 4.6l-.9.9" stroke="var(--hg-sun)"/><path d="M17.5 20H9.5a4.5 4.5 0 1 1 4.1-6.3h.4a3.2 3.2 0 0 1 3.5 6.3Z" stroke="var(--hg-muted)" fill="var(--hg-bg)"/>',
    cloud: '<path d="M17.5 19H8.5a5 5 0 1 1 4.6-7h.6a3.6 3.6 0 0 1 3.8 7Z" stroke="var(--hg-muted)"/>',
    rain: '<path d="M17.5 15H8.5a5 5 0 1 1 4.6-7h.6a3.6 3.6 0 0 1 3.8 7Z" stroke="var(--hg-muted)"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3" stroke="var(--hg-rain)"/>',
    snow: '<path d="M17.5 15H8.5a5 5 0 1 1 4.6-7h.6a3.6 3.6 0 0 1 3.8 7Z" stroke="var(--hg-muted)"/><path d="M9 19h.01M13 20h.01M17 19h.01M11 22h.01M15 22h.01" stroke="var(--hg-muted)" stroke-width="2.4"/>',
    storm: '<path d="M17.5 15H8.5a5 5 0 1 1 4.6-7h.6a3.6 3.6 0 0 1 3.8 7Z" stroke="var(--hg-muted)"/><path d="m13 15-2 4h3l-2 4" stroke="var(--hg-sun)"/>',
    fog: '<path d="M4 10h16M4 14h16M6 18h12M7 6h10" stroke="var(--hg-muted)"/>',
    wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2" stroke="var(--hg-muted)"/>',
  };
  const WX_FOR = {
    sunny: "sun", "clear-night": "moon", partlycloudy: "partly", cloudy: "cloud", rainy: "rain", pouring: "rain",
    snowy: "snow", "snowy-rainy": "snow", hail: "snow", lightning: "storm", "lightning-rainy": "storm", fog: "fog",
    windy: "wind", "windy-variant": "wind", exceptional: "cloud",
  };

  /* -------------------------------------------------------------- the card */
  const CARD_CSS = `
  :host{display:block;--hg-ink:var(--primary-text-color,#212121);--hg-muted:var(--secondary-text-color,#727272);
    --hg-bg:var(--ha-card-background,var(--card-background-color,#fff));--hg-sun:color-mix(in srgb,var(--state-sun-above_horizon-color,var(--amber-color,#ffc107)) 80%,var(--hg-ink));
    --hg-rain:var(--blue-color,#2196f3)}
  ha-card{overflow:hidden;color:var(--hg-ink)}
  ha-card.plain{background:transparent;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
  ha-card.no-border{border-color:transparent}
  .inner{padding:12px 16px 14px}
  .head{display:flex;align-items:center;justify-content:space-between;gap:16px}
  .head:not(:last-child){margin-bottom:8px}
  .titles{min-width:0}
  .date{margin:0;font-size:13px;line-height:18px;color:var(--hg-muted)}
  .date::first-letter{text-transform:uppercase}
  .title{margin:2px 0 0;font-size:22px;line-height:1.25;font-weight:600;letter-spacing:-.01em;overflow-wrap:anywhere}
  .wx{flex:none;display:flex;align-items:center;gap:8px;padding:4px 0 4px 4px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .wx svg{width:34px;height:34px;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .wx .temp{display:block;font-size:22px;line-height:1.1;font-weight:600;font-variant-numeric:tabular-nums}
  .wx .cond{display:block;font-size:12px;line-height:15px;color:var(--hg-muted);white-space:nowrap}
  .text{margin:0;font-size:16px;line-height:30px;overflow-wrap:anywhere}
  .text:empty{display:none}
  .chip{display:inline-flex;align-items:center;gap:5px;height:26px;max-width:100%;padding:0 8px 0 6px;border:0;border-radius:8px;
    background:color-mix(in srgb,var(--hg-c) 14%,transparent);color:var(--hg-ink);font:inherit;font-size:15px;font-weight:500;
    vertical-align:baseline;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .15s ease,transform .12s ease}
  .chip:hover{background:color-mix(in srgb,var(--hg-c) 22%,transparent)}
  .chip:active{transform:scale(.97)}
  .chip ha-state-icon,.chip ha-icon{--mdc-icon-size:16px;color:color-mix(in srgb,var(--hg-c) 75%,var(--hg-ink));display:inline-flex}
  .chip .v{font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chip .m{color:var(--hg-muted);font-weight:400}
  .chip[disabled]{cursor:default}
  .err{color:var(--error-color,#db4437);font-size:.9em}
  button:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:2px}
  @media (prefers-reduced-motion:reduce){.chip{transition:none}}
  `;

  class HeaderGlanceCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = null;
      this._hass = null;
      this._tpl = new Map();       // template -> { result, error, unsub }
      this._forecast = null;
      this._forecastFor = "";
      this._forecastUnsub = null;
      this._sig = "";
      this._timer = null;
      this.shadowRoot.innerHTML = `<style>${CARD_CSS}</style><ha-card><div class="inner"></div></ha-card>`;
      this._card = this.shadowRoot.querySelector("ha-card");
      this._inner = this.shadowRoot.querySelector(".inner");
    }

    static getConfigElement() { return document.createElement(EDITOR_TAG); }
    static getStubConfig(hass) {
      const ids = Object.keys(hass?.states || {});
      const weather = ids.find((id) => id.startsWith("weather."));
      const lock = ids.find((id) => id.startsWith("lock."));
      const person = ids.find((id) => id.startsWith("person."));
      const nb = /^(nb|no|nn)/.test(String(hass?.locale?.language || hass?.language || ""));
      const parts = [];
      if (person) parts.push(nb ? `{{${person}}}.` : `{{${person}}}.`);
      if (lock) parts.push(nb ? `Inngangsdøren er {{${lock}}}.` : `The door is {{${lock}}}.`);
      return { greeting: true, show_date: true, ...(weather ? { weather_entity: weather } : {}), content: parts.join(" "), chips: {} };
    }
    getCardSize() { return 2; }
    getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }

    setConfig(raw) {
      if (!isObj(raw)) throw new Error("Header Glance: invalid configuration");
      this._config = normalize(raw).config;
      this._sig = "";
      this._card.classList.toggle("plain", this._config.show_background !== true);
      this._card.classList.toggle("no-border", this._config.show_border !== true);
      if (this._hass) { this._syncSubscriptions(); this._render(); }
    }

    set hass(h) {
      const first = !this._hass;
      this._hass = h;
      pickLang(h);
      if (first || this.isConnected) this._syncSubscriptions();
      this._render();
    }
    get hass() { return this._hass; }

    connectedCallback() {
      // Greeting and date change over time even when no entity changes.
      this._timer = setInterval(() => { this._sig = ""; this._render(); }, 60000);
      if (this._hass) { this._syncSubscriptions(); this._render(); }
    }
    disconnectedCallback() {
      clearInterval(this._timer);
      for (const v of this._tpl.values()) this._unsub(v.unsub);
      this._tpl.clear();
      this._unsub(this._forecastUnsub);
      this._forecastUnsub = null;
      this._forecastFor = "";
    }
    _unsub(p) { if (p) Promise.resolve(p).then((fn) => { try { fn?.(); } catch (_) { /* gone */ } }).catch(() => {}); }

    /* templates (old [[ ]] syntax and chips with display: template) */
    _templates() {
      const list = new Set();
      if (!this._config) return list;
      for (const tok of parseContent(this._config.content)) {
        if (tok.type === "jinja") list.add(tok.template);
        if (tok.type === "entity") { const o = this._config.chips[tok.entity]; if (o?.display === "template" && o.template) list.add(o.template); }
        if (tok.type === "button") { const b = (this._config.buttons || []).find((x) => x.id === tok.id); if (b?.template) list.add(b.template); }
      }
      return list;
    }
    _syncSubscriptions() {
      if (!this._hass?.connection || !this._config || !this.isConnected) return;
      const wanted = this._templates();
      for (const [tpl, v] of this._tpl) if (!wanted.has(tpl)) { this._unsub(v.unsub); this._tpl.delete(tpl); }
      for (const tpl of wanted) {
        if (this._tpl.has(tpl)) continue;
        const entry = { result: undefined, error: false, unsub: null };
        this._tpl.set(tpl, entry);
        entry.unsub = this._hass.connection.subscribeMessage((msg) => {
          if (msg?.error) entry.error = true; else { entry.error = false; entry.result = msg?.result; }
          this._sig = ""; this._render();
        }, { type: "render_template", template: tpl, variables: { user: this._hass.user?.name || "" }, strict: false, report_errors: true })
          .catch(() => { entry.error = true; this._sig = ""; this._render(); });
      }
      // daily forecast for today's high and low
      const we = this._config.weather_entity || "";
      if (we !== this._forecastFor) {
        this._unsub(this._forecastUnsub);
        this._forecastUnsub = null;
        this._forecast = null;
        this._forecastFor = we;
        if (we) {
          this._forecastUnsub = this._hass.connection.subscribeMessage((msg) => { this._forecast = msg?.forecast || null; this._sig = ""; this._render(); },
            { type: "weather/subscribe_forecast", entity_id: we, forecast_type: "daily" }).catch(() => null);
        }
      }
    }

    _signature() {
      const h = this._hass, c = this._config;
      const ids = new Set();
      for (const tok of parseContent(c.content)) {
        if (tok.type === "entity") ids.add(tok.entity);
        if (tok.type === "button") { const b = (c.buttons || []).find((x) => x.id === tok.id); if (b?.entity) ids.add(b.entity); }
      }
      if (c.weather_entity) ids.add(c.weather_entity);
      return [LANG, h.user?.name, ...[...ids].map((id) => { const s = h.states[id]; return s ? `${id}:${s.state}:${s.last_updated}` : id; })].join("|");
    }

    _render() {
      if (!this._config || !this._hass) return;
      const sig = this._signature();
      if (sig === this._sig) return;
      this._sig = sig;
      const c = this._config, h = this._hass;
      const frag = document.createDocumentFragment();

      // header: date + greeting/title, weather on the right
      const head = document.createElement("div");
      head.className = "head";
      const titles = document.createElement("div");
      titles.className = "titles";
      if (c.show_date !== false) {
        const d = document.createElement("p");
        d.className = "date";
        d.textContent = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long" }).format(new Date());
        titles.append(d);
      }
      const title = document.createElement("h2");
      title.className = "title";
      if (c.title) title.textContent = String(c.title).replace(/\{\{\s*user\s*\}\}/g, firstName(h));
      else if (c.greeting !== false) {
        const hr = new Date().getHours();
        const greet = hr < 5 ? t("night") : hr < 10 ? t("morning") : hr < 12 ? t("forenoon") : hr < 18 ? t("afternoon") : hr < 23 ? t("evening") : t("night");
        const name = firstName(h);
        title.textContent = name ? t("greetName", { greet, name }) : greet;
      }
      if (title.textContent) titles.append(title);
      if (titles.childNodes.length) head.append(titles);
      const wx = this._weather();
      if (wx) head.append(wx);
      if (head.childNodes.length) frag.append(head);

      // the sentence with chips
      const p = document.createElement("p");
      p.className = "text";
      let prevText = "";
      for (const tok of parseContent(c.content)) {
        if (tok.type === "text") { p.append(document.createTextNode(tok.text)); prevText = tok.text; continue; }
        if (tok.type === "user") { p.append(document.createTextNode(firstName(h))); prevText = "x"; continue; }
        if (tok.type === "jinja") {
          const e = this._tpl.get(tok.template);
          const span = document.createElement("span");
          if (e?.error) { span.className = "err"; span.textContent = t("templateError"); } else span.textContent = e?.result ?? t("loading");
          p.append(span); prevText = "x"; continue;
        }
        let entity, opts;
        if (tok.type === "entity") { entity = tok.entity; opts = c.chips[entity] || {}; }
        else {
          const b = (c.buttons || []).find((x) => x.id === tok.id);
          if (!b) continue;
          entity = b.entity; opts = { display: b.template ? "template" : b.attribute ? "attribute" : "state", template: b.template, attribute: b.attribute,
            prefix: b.prefix, suffix: [b.unit, b.name, b.suffix].filter(Boolean).join(" "), icon: b.icon, color: b.accent,
            tap_action: b.tap_action, hold_action: b.hold_action, double_tap_action: b.double_tap_action };
        }
        p.append(this._chip(entity, opts, prevText));
        prevText = "x";
      }
      if (p.childNodes.length) frag.append(p);
      this._inner.replaceChildren(frag);
    }

    _value(entity, opts, prevText) {
      const h = this._hass;
      const s = entity ? h.states[entity] : null;
      let v;
      if (opts.display === "template" && opts.template) {
        const e = this._tpl.get(opts.template);
        if (e?.error) return { text: t("templateError"), error: true };
        v = e?.result ?? t("loading");
      } else if (!s) return { text: t("unavailable"), error: false };
      else if (opts.display === "attribute" && opts.attribute) {
        const a = s.attributes?.[opts.attribute];
        try { v = h.formatEntityAttributeValue ? h.formatEntityAttributeValue(s, opts.attribute) : String(a ?? ""); } catch (_) { v = String(a ?? ""); }
      } else {
        try { v = h.formatEntityState ? h.formatEntityState(s) : `${s.state}${s.attributes?.unit_of_measurement ? " " + s.attributes.unit_of_measurement : ""}`; }
        catch (_) { v = s.state; }
      }
      v = String(v ?? "");
      // Mid-sentence words start with a small letter ("the door is locked"), numbers are untouched.
      const midSentence = prevText !== "" && !/[.!?:]\s*$/.test(prevText) && !/\n\s*$/.test(prevText);
      if (midSentence && /^\p{Lu}\p{Ll}/u.test(v)) v = v.charAt(0).toLocaleLowerCase(LOCALE) + v.slice(1);
      return { text: v, error: false };
    }

    _chip(entity, opts, prevText) {
      const h = this._hass;
      const s = entity ? h.states[entity] : null;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "chip";
      el.style.setProperty("--hg-c", chipColour(s, opts));
      if (opts.icon) { const i = document.createElement("ha-icon"); i.icon = opts.icon; i.setAttribute("icon", opts.icon); el.append(i); }
      else if (s) { const i = document.createElement("ha-state-icon"); i.hass = h; i.stateObj = s; el.append(i); }
      const val = this._value(entity, opts, prevText);
      if (opts.prefix) { const m = document.createElement("span"); m.className = "m"; m.textContent = `${opts.prefix} `; el.append(m); }
      const v = document.createElement("span");
      v.className = "v" + (val.error ? " err" : "");
      v.textContent = val.text + (opts.suffix ? ` ${opts.suffix}` : "");
      el.append(v);
      const name = s?.attributes?.friendly_name || entity || "";
      el.setAttribute("aria-label", `${name}: ${v.textContent}`);
      this._bindActions(el, entity, opts);
      return el;
    }

    _weather() {
      const c = this._config, h = this._hass;
      const s = c.weather_entity ? h.states[c.weather_entity] : null;
      if (!s) return null;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "wx";
      const icon = WX[WX_FOR[s.state] || "cloud"];
      const unit = s.attributes?.temperature_unit || "°";
      const temp = s.attributes?.temperature;
      const tempTxt = temp == null ? "–" : `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(temp)}°`;
      let cond = "";
      try { cond = h.formatEntityState ? h.formatEntityState(s) : s.state; } catch (_) { cond = s.state; }
      const today = Array.isArray(this._forecast) ? this._forecast[0] : null;
      const hl = today && today.temperature != null && today.templow != null
        ? ` · ${t("high", { h: Math.round(today.temperature), l: Math.round(today.templow) })}` : "";
      el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span><span class="temp"></span><span class="cond"></span></span>`;
      el.querySelector(".temp").textContent = tempTxt;
      el.querySelector(".cond").textContent = cond + hl;
      el.setAttribute("aria-label", t("weatherAria", { cond, temp: `${tempTxt}${unit.replace("°", "")}` }));
      this._bindActions(el, c.weather_entity, { tap_action: c.weather_tap_action });
      return el;
    }

    // Uses Home Assistant's own action handling (more-info, navigate, toggle, perform-action, url …).
    _bindActions(el, entity, opts) {
      const config = { entity, tap_action: opts.tap_action || { action: "more-info" } };
      if (opts.hold_action) config.hold_action = opts.hold_action;
      if (opts.double_tap_action) config.double_tap_action = opts.double_tap_action;
      const fire = (action) => this.dispatchEvent(new CustomEvent("hass-action", { bubbles: true, composed: true, detail: { config, action } }));
      let holdTimer = null, held = false, lastTap = 0, tapTimer = null;
      el.addEventListener("pointerdown", () => {
        held = false;
        if (!config.hold_action) return;
        holdTimer = setTimeout(() => { held = true; fire("hold"); }, 500);
      });
      const cancel = () => clearTimeout(holdTimer);
      el.addEventListener("pointerup", cancel);
      el.addEventListener("pointerleave", cancel);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (held) { held = false; return; }
        if (config.double_tap_action) {
          const now = Date.now();
          if (now - lastTap < 250) { clearTimeout(tapTimer); lastTap = 0; fire("double_tap"); return; }
          lastTap = now;
          tapTimer = setTimeout(() => fire("tap"), 250);
          return;
        }
        fire("tap");
      });
    }
  }

  /* ------------------------------------------------------------ the editor */
  const EDITOR_CSS = `
  :host{display:block;--ed-ink:var(--primary-text-color,#212121);--ed-muted:var(--secondary-text-color,#727272);
    --ed-line:var(--divider-color,rgba(0,0,0,.12));--ed-accent:var(--primary-color,#03a9f4);
    --ed-field:var(--input-fill-color,color-mix(in srgb,var(--ed-ink) 5%,transparent));--ed-card:var(--card-background-color,#fff)}
  *{box-sizing:border-box}
  .ed{display:flex;flex-direction:column;gap:22px;color:var(--ed-ink)}
  h3{margin:0 0 8px;font-size:15px;font-weight:600}
  .sec{display:flex;flex-direction:column;gap:6px}
  .notice{padding:10px 12px;border-radius:8px;background:color-mix(in srgb,var(--ed-accent) 12%,transparent);font-size:13px}
  .sw{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer}
  .sw .l{flex:1;font-size:14px}.sw .h{display:block;font-size:12px;color:var(--ed-muted)}
  .sw input{appearance:none;-webkit-appearance:none;margin:0;width:36px;height:20px;border-radius:999px;background:color-mix(in srgb,var(--ed-ink) 26%,transparent);position:relative;cursor:pointer;flex:none;transition:background-color .15s}
  .sw input::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}
  .sw input:checked{background:var(--ed-accent)}.sw input:checked::after{transform:translateX(16px)}
  label.f{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--ed-muted)}
  .f input,.f select,.f textarea{font:inherit;font-size:14px;color:var(--ed-ink);min-height:44px;padding:8px 10px;border:0;border-bottom:1px solid var(--ed-muted);border-radius:6px 6px 0 0;background:var(--ed-field);width:100%}
  .f textarea{min-height:72px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;resize:vertical}
  .grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .rich{min-height:104px;padding:10px 12px;border:1px solid var(--ed-line);border-radius:8px;font-size:15px;line-height:30px;outline:none;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--ed-card)}
  .rich:focus{border-color:var(--ed-accent);box-shadow:0 0 0 1px var(--ed-accent)}
  .rich .tok{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;margin:0 1px;border-radius:6px;background:color-mix(in srgb,var(--ed-accent) 13%,transparent);
    color:color-mix(in srgb,var(--ed-accent) 70%,var(--ed-ink));font-size:14px;line-height:24px;vertical-align:baseline;cursor:pointer;user-select:all}
  .rich .tok.on{box-shadow:0 0 0 2px var(--ed-accent)}
  .rich .tok.user{background:color-mix(in srgb,var(--ed-ink) 8%,transparent);color:var(--ed-ink)}
  .bar{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
  .bar .hint{font-size:12px;color:var(--ed-muted)}.bar .btns{display:flex;gap:6px}
  button.b{font:inherit;font-size:14px;font-weight:500;min-height:36px;padding:0 12px;border:1px solid var(--ed-line);border-radius:8px;background:var(--ed-card);color:var(--ed-accent);cursor:pointer}
  button.link{font:inherit;font-size:14px;font-weight:500;min-height:36px;padding:0 4px;border:0;background:none;color:var(--error-color,#db4437);cursor:pointer;align-self:flex-start}
  .picker{position:absolute;right:0;top:calc(100% + 6px);z-index:5;width:min(340px,100%);padding:8px;border-radius:12px;background:var(--ed-card);box-shadow:0 8px 28px rgba(0,0,0,.22)}
  .picker input{font:inherit;font-size:14px;width:100%;min-height:40px;padding:0 10px;border:0;border-radius:8px;background:var(--ed-field);color:var(--ed-ink)}
  .picker ul{list-style:none;margin:6px 0 0;padding:0;max-height:260px;overflow:auto}
  .picker li button{font:inherit;width:100%;display:flex;flex-direction:column;align-items:flex-start;min-height:46px;padding:4px 10px;border:0;border-radius:8px;background:none;color:var(--ed-ink);text-align:left;cursor:pointer}
  .picker li button:hover,.picker li button.act{background:color-mix(in srgb,var(--ed-ink) 6%,transparent)}
  .picker li .n{font-size:14px}.picker li .e{font-size:12px;color:var(--ed-muted)}
  .picker .none{padding:10px;font-size:13px;color:var(--ed-muted)}
  .chiprow{border:1px solid var(--ed-line);border-radius:10px;overflow:hidden}
  .chiprow.open{border-color:var(--ed-accent)}
  .chiprow>button{font:inherit;width:100%;display:flex;align-items:center;gap:10px;min-height:48px;padding:0 12px;border:0;background:none;color:var(--ed-ink);text-align:left;cursor:pointer}
  .chiprow .nm{flex:1;min-width:0;display:flex;flex-direction:column}.chiprow .nm span:first-child{font-size:14px}
  .chiprow .nm span:last-child{font-size:12px;color:var(--ed-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chiprow .val{font-size:14px;font-weight:500;white-space:nowrap;max-width:40%;overflow:hidden;text-overflow:ellipsis}
  .chiprow .chev{color:var(--ed-muted);transition:transform .15s}.chiprow.open .chev{transform:rotate(90deg)}
  .chiprow .body{display:flex;flex-direction:column;gap:12px;padding:6px 12px 12px;background:color-mix(in srgb,var(--ed-ink) 3%,transparent)}
  .seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;border-radius:10px;background:color-mix(in srgb,var(--ed-ink) 7%,transparent)}
  .seg button{font:inherit;font-size:13px;min-height:34px;border:0;border-radius:7px;background:none;color:var(--ed-muted);cursor:pointer}
  .seg button[aria-pressed=true]{background:var(--ed-card);color:var(--ed-ink);font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.12)}
  .empty{font-size:13px;color:var(--ed-muted);padding:4px 0}
  button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--ed-accent);outline-offset:2px}
  `;
  const COLOUR_CHOICES = ["auto", "green", "red", "amber", "orange", "blue", "light-blue", "teal", "purple", "pink", "grey"];

  class HeaderGlanceEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = null;
      this._hass = null;
      this._open = null;           // entity whose chip settings are open
      this._picker = null;         // { query, active }
      this._savedRange = null;
      this._emitted = [];
      this._migrated = false;
      this._commitTimer = null;
    }
    set hass(h) {
      const first = !this._hass;
      this._hass = h;
      pickLang(h);
      if (first && this._config) this._render();
    }
    get hass() { return this._hass; }

    setConfig(raw) {
      const { config, migrated } = normalize(raw);
      const sig = canonical(config);
      // Home Assistant echoes every change back; ignore our own echoes so the caret stays put.
      this._emitted = this._emitted.filter((x) => Date.now() - x.at < 5000);
      if (this._config && (this._emitted.some((x) => x.sig === sig) || canonical(this._config) === sig)) return;
      this._config = config;
      if (migrated) { this._migrated = true; setTimeout(() => this._commit(), 0); }
      this._render();
    }
    connectedCallback() { if (this._config) this._render(); }

    _commit() {
      if (!this._config) return;
      const config = clone(this._config);
      // only keep chip settings for entities still in the text
      const used = new Set(parseContent(config.content).filter((x) => x.type === "entity").map((x) => x.entity));
      for (const k of Object.keys(config.chips || {})) if (!used.has(k) || !Object.keys(config.chips[k]).length) delete config.chips[k];
      if (!Object.keys(config.chips || {}).length) delete config.chips;
      this._emitted.push({ sig: canonical(normalize(config).config), at: Date.now() });
      this._emitted = this._emitted.slice(-30);
      this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config } }));
    }
    _set(key, value) {
      if (value === "" || value === undefined || value === null) delete this._config[key]; else this._config[key] = value;
      this._commit();
    }
    _chipOpts(entity) { this._config.chips = this._config.chips || {}; return (this._config.chips[entity] = this._config.chips[entity] || {}); }
    _setChip(entity, key, value) {
      const o = this._chipOpts(entity);
      if (value === "" || value === undefined || value === null || (key === "color" && value === "auto") || (key === "display" && value === "state")) delete o[key];
      else o[key] = value;
      this._commit();
    }

    _name(entity) { return this._hass?.states?.[entity]?.attributes?.friendly_name || entity; }
    _valueText(entity) {
      const s = this._hass?.states?.[entity];
      if (!s) return t("unavailable");
      try { return this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state; } catch (_) { return s.state; }
    }

    _el(tag, attrs = {}, ...kids) {
      const el = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k === "value") el.value = v;
        else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
        else if (k in el && typeof v !== "string") el[k] = v;
        else el.setAttribute(k, v === true ? "" : v);
      }
      for (const k of kids) if (k != null) el.append(k);
      return el;
    }
    _switch(label, checked, onchange, hint) {
      const input = this._el("input", { type: "checkbox", role: "switch", checked, onchange: (e) => onchange(e.target.checked) });
      return this._el("label", { class: "sw" }, this._el("span", { class: "l" }, document.createTextNode(label), hint ? this._el("span", { class: "h", text: hint }) : null), input);
    }
    _field(label, control) { return this._el("label", { class: "f" }, document.createTextNode(label), control); }
    _actionField(label, current, onchange, entityLabel) {
      const a = current?.action || "more-info";
      const wrap = this._el("div", { class: "sec" });
      const sel = this._el("select", {
        onchange: (e) => {
          const v = e.target.value;
          onchange(v === "more-info" ? null : v === "navigate" ? { action: "navigate", navigation_path: current?.navigation_path || "" } : { action: v });
          this._render();
        },
      }, ...[["more-info", t("actMore")], ["navigate", t("actNav")], ["toggle", t("actToggle")], ["none", t("actNone")]]
        .map(([v, l]) => this._el("option", { value: v, text: l, selected: a === v })));
      if (!["more-info", "navigate", "toggle", "none"].includes(a)) sel.append(this._el("option", { value: a, text: a, selected: true }));
      wrap.append(this._field(label, sel));
      if (a === "navigate") {
        wrap.append(this._field(t("navPath"), this._el("input", { value: current?.navigation_path || "", placeholder: "#popup",
          onchange: (e) => onchange({ action: "navigate", navigation_path: e.target.value.trim() }) })));
      }
      return wrap;
    }

    _render() {
      if (!this._config) return;
      pickLang(this._hass);
      // If the text box had focus, put the caret back where it was after rebuilding.
      const hadFocus = !!this._rich && this._rich.isConnected && this.shadowRoot.activeElement === this._rich;
      if (hadFocus) this._saveRange(this._rich);
      const c = this._config;
      const root = this._el("div", { class: "ed" });
      if (this._migrated) root.append(this._el("div", { class: "notice", role: "status", text: t("migrated") }));

      // header
      const weathers = Object.keys(this._hass?.states || {}).filter((id) => id.startsWith("weather.")).sort();
      if (c.weather_entity && !weathers.includes(c.weather_entity)) weathers.unshift(c.weather_entity);
      const wxSel = this._el("select", { onchange: (e) => { this._set("weather_entity", e.target.value); this._render(); } },
        this._el("option", { value: "", text: t("noWeather"), selected: !c.weather_entity }),
        ...weathers.map((id) => this._el("option", { value: id, text: `${this._name(id)} · ${id}`, selected: c.weather_entity === id })));
      root.append(this._el("div", { class: "sec" },
        this._el("h3", { text: t("secHeader") }),
        this._switch(t("greeting"), c.greeting !== false && !c.title, (v) => { if (v) delete c.title; this._set("greeting", v ? undefined : false); this._render(); },
          t("greetingHint", { name: firstName(this._hass) || "Anna" })),
        this._switch(t("showDate"), c.show_date !== false, (v) => this._set("show_date", v ? undefined : false)),
        this._field(t("title"), this._el("input", { value: c.title || "", placeholder: t("titlePh"), onchange: (e) => { this._set("title", e.target.value.trim()); this._render(); } })),
        this._field(t("weather"), wxSel),
        c.weather_entity ? this._actionField(t("weatherTap"), c.weather_tap_action, (v) => this._set("weather_tap_action", v)) : null));

      // text with chips
      const rich = this._el("div", { class: "rich", contenteditable: "true", role: "textbox", "aria-multiline": "true", "aria-label": t("secText") });
      this._fillRich(rich);
      rich.addEventListener("input", (e) => this._onRichInput(e, rich));
      rich.addEventListener("click", (e) => {
        const tok = e.target.closest?.(".tok[data-entity]");
        if (tok) { this._flush(rich); this._open = this._open === tok.dataset.entity ? null : tok.dataset.entity; this._render(); }
        else if (this._picker) { this._picker = null; this._render(); }
      });
      rich.addEventListener("keyup", () => this._saveRange(rich));
      rich.addEventListener("mouseup", () => this._saveRange(rich));
      rich.addEventListener("blur", () => this._flush(rich));
      this._rich = rich;
      const bar = this._el("div", { class: "bar" },
        this._el("span", { class: "hint", text: t("textHint") }),
        this._el("span", { class: "btns" },
          this._el("button", { class: "b", type: "button", text: t("insertName"), onclick: () => this._insertToken("{{user}}") }),
          this._el("button", { class: "b", type: "button", text: t("insert"), onclick: () => { this._saveRange(rich); this._openPicker(); } })));
      if (this._picker) bar.append(this._pickerEl());
      root.append(this._el("div", { class: "sec" }, this._el("h3", { text: t("secText") }), rich, bar));

      // chip list
      root.append(this._chipList());

      // appearance
      root.append(this._el("div", { class: "sec" }, this._el("h3", { text: t("secLook") }),
        this._switch(t("showBg"), c.show_background === true, (v) => this._set("show_background", v || undefined)),
        this._switch(t("showBorder"), c.show_border === true, (v) => this._set("show_border", v || undefined))));

      this.shadowRoot.replaceChildren(this._el("style", { text: EDITOR_CSS }), root);
      if (this._picker) this.shadowRoot.querySelector(".picker input")?.focus();
      else if (hadFocus) { rich.focus(); this._setCaret(rich, this._savedRange); }
    }
    _setCaret(rich, offset) {
      if (offset == null) return;
      let left = offset;
      const range = document.createRange();
      const walk = (node) => {
        for (const n of node.childNodes) {
          if (n.nodeType === 3) {
            const len = n.nodeValue.length;
            if (left <= len) { range.setStart(n, left); return true; }
            left -= len;
          } else if (n.dataset?.token) {
            left -= n.dataset.token.length;
            if (left <= 0) { range.setStartAfter(n); return true; }
          } else if (n.nodeName === "BR") {
            left -= 1;
            if (left <= 0) { range.setStartAfter(n); return true; }
          } else if (walk(n)) return true;
        }
        return false;
      };
      if (!walk(rich)) { range.selectNodeContents(rich); range.collapse(false); }
      range.collapse(true);
      const sel = this.shadowRoot.getSelection ? this.shadowRoot.getSelection() : window.getSelection();
      if (sel) { sel.removeAllRanges(); sel.addRange(range); }
    }

    _chipRow(entity) {
      const open = this._open === entity;
      const o = this._config.chips?.[entity] || {};
      const display = o.display || "state";
      const row = this._el("div", { class: "chiprow" + (open ? " open" : "") });
      row.append(this._el("button", { type: "button", "aria-expanded": String(open), onclick: () => { this._open = open ? null : entity; this._render(); } },
        this._el("span", { class: "nm" }, this._el("span", { text: this._name(entity) }), this._el("span", { text: entity })),
        this._el("span", { class: "val", text: this._valueText(entity) }),
        this._el("span", { class: "chev", "aria-hidden": "true", text: "›" })));
      if (!open) return row;
      const body = this._el("div", { class: "body" });
      const seg = this._el("div", { class: "seg", role: "group", "aria-label": t("shows") },
        ...[["state", t("showState")], ["attribute", t("showAttr")], ["template", t("showTpl")]].map(([v, l]) =>
          this._el("button", { type: "button", "aria-pressed": String(display === v), text: l, onclick: () => { this._setChip(entity, "display", v); this._render(); } })));
      body.append(seg);
      if (display === "attribute") {
        const attrs = Object.keys(this._hass?.states?.[entity]?.attributes || {}).filter((a) => !["friendly_name", "icon", "entity_picture", "supported_features"].includes(a));
        body.append(this._field(t("attribute"), this._el("select", { onchange: (e) => this._setChip(entity, "attribute", e.target.value) },
          this._el("option", { value: "", text: "—", selected: !o.attribute }),
          ...attrs.map((a) => this._el("option", { value: a, text: a, selected: o.attribute === a })))));
      }
      if (display === "template") {
        body.append(this._field(t("template"), this._el("textarea", { value: o.template || "", placeholder: t("tplHint"), onchange: (e) => this._setChip(entity, "template", e.target.value.trim()) })));
      }
      body.append(this._el("div", { class: "grid2" },
        this._field(t("prefix"), this._el("input", { value: o.prefix || "", onchange: (e) => this._setChip(entity, "prefix", e.target.value.trim()) })),
        this._field(t("suffix"), this._el("input", { value: o.suffix || "", onchange: (e) => this._setChip(entity, "suffix", e.target.value.trim()) }))));
      body.append(this._field(t("colour"), this._el("select", { onchange: (e) => this._setChip(entity, "color", e.target.value) },
        ...COLOUR_CHOICES.map((v) => this._el("option", { value: v, text: v === "auto" ? t("colAuto") : v, selected: (o.color || "auto") === v })))));
      body.append(this._actionField(t("tap"), o.tap_action, (v) => this._setChip(entity, "tap_action", v)));
      body.append(this._el("button", { class: "link", type: "button", text: t("remove"), onclick: () => this._removeEntity(entity) }));
      row.append(body);
      return row;
    }

    /* ----- rich text: content <-> DOM ----- */
    _fillRich(rich) {
      for (const tok of parseContent(this._config.content)) {
        if (tok.type === "text") rich.append(document.createTextNode(tok.text));
        else if (tok.type === "user") rich.append(this._tokEl("{{user}}", t("userChip"), null));
        else if (tok.type === "entity") rich.append(this._tokEl(`{{${tok.entity}}}`, this._name(tok.entity), tok.entity));
        else if (tok.type === "button") rich.append(this._tokEl(`{{button:${tok.id}}}`, tok.id, null));
        else rich.append(document.createTextNode(`[[ ${tok.template} ]]`));
      }
    }
    _tokEl(token, label, entity) {
      const el = this._el("span", { class: "tok" + (entity ? "" : " user") + (entity && this._open === entity ? " on" : ""), contenteditable: "false", "data-token": token, "data-entity": entity || null, text: label });
      return el;
    }
    _serialize(node) {
      let out = "";
      node.childNodes.forEach((n, i) => {
        if (n.nodeType === 3) out += n.nodeValue.replace(/ /g, " ");
        else if (n.dataset?.token) out += n.dataset.token;
        else if (n.nodeName === "BR") out += "\n";
        else if (n.nodeName === "DIV" || n.nodeName === "P") out += (i > 0 && !out.endsWith("\n") ? "\n" : "") + this._serialize(n);
        else out += this._serialize(n);
      });
      return out;
    }
    _onRichInput(e, rich) {
      if (e.data === "@") {
        // remove the typed @ and open the entity picker at the caret
        const sel = this.shadowRoot.getSelection ? this.shadowRoot.getSelection() : window.getSelection();
        if (sel && sel.rangeCount) {
          const r = sel.getRangeAt(0);
          if (r.startContainer.nodeType === 3 && r.startOffset > 0 && r.startContainer.nodeValue[r.startOffset - 1] === "@") {
            const node = r.startContainer, off = r.startOffset - 1;
            node.nodeValue = node.nodeValue.slice(0, off) + node.nodeValue.slice(off + 1);
            const nr = document.createRange(); nr.setStart(node, off); nr.collapse(true);
            sel.removeAllRanges(); sel.addRange(nr);
          }
        }
        this._saveRange(rich);
        this._config.content = this._serialize(rich);
        this._openPicker();
        return;
      }
      clearTimeout(this._commitTimer);
      this._commitTimer = setTimeout(() => this._flush(rich), 400);
    }
    _flush(rich) {
      clearTimeout(this._commitTimer);
      if (!rich.isConnected) return;
      const next = this._serialize(rich);
      if (next === this._config.content) return;
      this._config.content = next;
      this._commit();
      // refresh only the chip list, keeping the caret in the text
      this._renderListOnly();
    }
    _chipList() {
      const entities = [...new Set(parseContent(this._config.content).filter((x) => x.type === "entity").map((x) => x.entity))];
      const list = this._el("div", { class: "sec", "data-part": "chips" }, this._el("h3", { text: t("secChips", { n: entities.length }) }));
      if (!entities.length) list.append(this._el("div", { class: "empty", text: t("noChips") }));
      for (const id of entities) list.append(this._chipRow(id));
      return list;
    }
    // Refreshes only the chip list, so the text box and its caret are left alone.
    _renderListOnly() {
      const old = this.shadowRoot.querySelector('[data-part="chips"]');
      if (old) old.replaceWith(this._chipList());
    }
    _saveRange(rich) {
      const sel = this.shadowRoot.getSelection ? this.shadowRoot.getSelection() : window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const r = sel.getRangeAt(0);
      if (rich.contains(r.startContainer)) {
        // store as a character offset in the serialized text so it survives re-rendering
        const pre = document.createRange();
        pre.selectNodeContents(rich);
        pre.setEnd(r.startContainer, r.startOffset);
        const tmp = document.createElement("div");
        tmp.append(pre.cloneContents());
        this._savedRange = this._serialize(tmp).length;
      }
    }
    _insertToken(token) {
      if (this._rich) this._config.content = this._serialize(this._rich);
      const s = this._config.content;
      const at = this._savedRange == null ? s.length : Math.min(this._savedRange, s.length);
      const before = s.slice(0, at), after = s.slice(at);
      const pad = before && !/\s$/.test(before) ? " " : "";
      const padAfter = after && !/^[\s.,!?]/.test(after) ? " " : "";
      this._config.content = `${before}${pad}${token}${padAfter}${after}`;
      this._savedRange = (before + pad + token + padAfter).length;
      this._commit();
      this._render();
    }
    _openPicker() { this._picker = { query: "", active: 0 }; this._render(); }
    _matches() {
      const q = (this._picker?.query || "").toLowerCase().trim();
      const prio = ["person", "lock", "sensor", "binary_sensor", "light", "switch", "climate", "media_player", "cover", "input_boolean", "weather"];
      return Object.values(this._hass?.states || {})
        .filter((s) => !q || s.entity_id.includes(q) || String(s.attributes?.friendly_name || "").toLowerCase().includes(q))
        .sort((a, b) => {
          const pa = prio.indexOf(a.entity_id.split(".")[0]), pb = prio.indexOf(b.entity_id.split(".")[0]);
          return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb) || String(a.attributes?.friendly_name || a.entity_id).localeCompare(String(b.attributes?.friendly_name || b.entity_id));
        })
        .slice(0, 40);
    }
    _pickerEl() {
      const items = this._matches();
      const pick = (id) => { this._picker = null; this._open = id; this._insertToken(`{{${id}}}`); };
      const input = this._el("input", { type: "search", value: this._picker.query, placeholder: t("search"), "aria-label": t("search"),
        oninput: (e) => { this._picker.query = e.target.value; this._picker.active = 0; this._refreshPickerList(); },
        onkeydown: (e) => {
          const list = this._matches();
          if (e.key === "Escape") { this._picker = null; this._render(); }
          else if (e.key === "ArrowDown") { e.preventDefault(); this._picker.active = Math.min(list.length - 1, this._picker.active + 1); this._refreshPickerList(); }
          else if (e.key === "ArrowUp") { e.preventDefault(); this._picker.active = Math.max(0, this._picker.active - 1); this._refreshPickerList(); }
          else if (e.key === "Enter") { e.preventDefault(); if (list[this._picker.active]) pick(list[this._picker.active].entity_id); }
        } });
      const ul = this._el("ul", { role: "listbox" });
      this._fillPickerList(ul, items, pick);
      this._pickFn = pick;
      return this._el("div", { class: "picker" }, input, ul);
    }
    _fillPickerList(ul, items, pick) {
      ul.replaceChildren();
      if (!items.length) { ul.append(this._el("li", { class: "none", text: t("noMatch") })); return; }
      items.forEach((s, i) => ul.append(this._el("li", { role: "option", "aria-selected": String(i === this._picker.active) },
        this._el("button", { type: "button", class: i === this._picker.active ? "act" : "", onclick: () => pick(s.entity_id) },
          this._el("span", { class: "n", text: s.attributes?.friendly_name || s.entity_id }), this._el("span", { class: "e", text: s.entity_id })))));
    }
    _refreshPickerList() {
      const ul = this.shadowRoot.querySelector(".picker ul");
      if (ul) this._fillPickerList(ul, this._matches(), this._pickFn);
    }
    _removeEntity(entity) {
      if (this._rich) this._config.content = this._serialize(this._rich);
      this._config.content = this._config.content.split(`{{${entity}}}`).join("").replace(/ {2,}/g, " ").replace(/ ([.,!?])/g, "$1");
      if (this._config.chips) delete this._config.chips[entity];
      this._open = null;
      this._commit();
      this._render();
    }
  }

  customElements.define(TAG, HeaderGlanceCard);
  if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, HeaderGlanceEditor);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === TAG)) {
    pickLang({ language: document.documentElement.lang });
    window.customCards.push({ type: TAG, name: t("cardName"), description: t("cardDesc"), preview: true, documentationURL: "https://github.com/sonkarlsen/header-glance" });
  }
  console.info(`%c HEADER GLANCE %c ${VERSION} `, "background:#555;color:#fff;font-weight:bold", "background:#03a9f4;color:#fff");
})();
