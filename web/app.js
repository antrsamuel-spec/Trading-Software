/* Chart page. Bar times stay in UTC; only the formatters convert for display,
   because shifting timestamps would create duplicates at the autumn DST change. */
(function () {
  "use strict";

  const FRESHNESS_POLL_MS = 30000;
  const BARS_POLL_MS = 60000;
  const INITIAL_VISIBLE_BARS = 300;
  const ETH_SHADE = "rgba(70, 95, 145, 0.18)";
  const PROVISIONAL_COLOR = "rgba(160, 170, 190, 0.45)";

  const LC = window.LightweightCharts;
  const el = (id) => document.getElementById(id);

  const state = {
    symbol: "ES", interval: "5m", source: "yfinance", timezone: "America/Chicago", days: null,
    meta: null, asOf: null, lastSignature: null, requestId: 0, sessionByTime: new Map(), barByTime: new Map(),
  };

  // ---- time formatting -------------------------------------------------------
  function zoneOption() {
    return state.timezone === "local" ? undefined : state.timezone;
  }

  function format(seconds, options) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: zoneOption(), hourCycle: "h23", ...options })
      .format(new Date(seconds * 1000));
  }

  function formatFull(seconds) {
    const date = format(seconds, { year: "numeric", month: "2-digit", day: "2-digit" });
    const clock = format(seconds, { hour: "2-digit", minute: "2-digit" });
    const zone = new Intl.DateTimeFormat("en-US", { timeZone: zoneOption(), timeZoneName: "short" })
      .formatToParts(new Date(seconds * 1000)).find((p) => p.type === "timeZoneName").value;
    return `${date} ${clock} ${zone}`;
  }

  function tickLabel(seconds, type) {
    const { Year, Month, DayOfMonth } = LC.TickMarkType;
    if (type === Year) return format(seconds, { year: "numeric" });
    if (type === Month) return format(seconds, { month: "short" });
    if (type === DayOfMonth) return format(seconds, { month: "short", day: "numeric" });
    return format(seconds, { hour: "2-digit", minute: "2-digit" });
  }

  // ---- session shading: solid bands drawn behind the candles -------------------
  class SessionShade {
    constructor() {
      this.runs = [];  // [firstIndex, lastIndex] of consecutive non-RTH bars
      this.chart = null;
      this.requestUpdate = null;
      const draw = (target) => this.draw(target);
      this.view = { zOrder: () => "bottom", renderer: () => ({ draw }) };
    }
    attached({ chart, requestUpdate }) { this.chart = chart; this.requestUpdate = requestUpdate; }
    detached() { this.chart = null; this.requestUpdate = null; }
    paneViews() { return [this.view]; }
    updateAllViews() {}
    setBars(bars) {
      this.runs = [];
      let start = null;
      bars.forEach((bar, i) => {
        const shaded = bar.session !== "rth";
        if (shaded && start === null) start = i;
        if (!shaded && start !== null) { this.runs.push([start, i - 1]); start = null; }
      });
      if (start !== null) this.runs.push([start, bars.length - 1]);
      if (this.requestUpdate) this.requestUpdate();
    }
    draw(target) {
      if (!this.chart) return;
      const scale = this.chart.timeScale();
      // logicalToCoordinate returns 0 for fractional positions in 5.2.1 (measured,
      // not documented), so use whole bar positions and add half a bar spacing.
      const origin = scale.logicalToCoordinate(0);
      const next = scale.logicalToCoordinate(1);
      if (origin === null || next === null) return;
      const half = (next - origin) / 2;
      target.useBitmapCoordinateSpace(({ context, bitmapSize, horizontalPixelRatio }) => {
        context.fillStyle = ETH_SHADE;
        for (const [first, last] of this.runs) {
          const left = scale.logicalToCoordinate(first) - half;
          const right = scale.logicalToCoordinate(last) + half;
          const x0 = Math.round(left * horizontalPixelRatio);
          const x1 = Math.round(right * horizontalPixelRatio);
          if (x1 < 0 || x0 > bitmapSize.width) continue;
          context.fillRect(x0, 0, x1 - x0, bitmapSize.height);
        }
      });
    }
  }

  // ---- chart -------------------------------------------------------------------
  const chart = LC.createChart(el("chart"), {
    autoSize: true,
    layout: {
      background: { type: "solid", color: "#0f1318" },
      textColor: "#b6c0cc",
      panes: { separatorColor: "#2a313b" },
    },
    grid: { vertLines: { color: "#1a2029" }, horzLines: { color: "#1a2029" } },
    crosshair: { mode: LC.CrosshairMode.Normal },
    rightPriceScale: { borderColor: "#2a313b" },
    timeScale: { borderColor: "#2a313b", timeVisible: true, secondsVisible: false, tickMarkFormatter: tickLabel },
    localization: { timeFormatter: formatFull },
  });

  const candles = chart.addSeries(LC.CandlestickSeries, {
    upColor: "#26a69a", downColor: "#ef5350", wickUpColor: "#26a69a", wickDownColor: "#ef5350",
    borderVisible: false,
  }, 0);
  const shade = new SessionShade();
  candles.attachPrimitive(shade);
  const markers = LC.createSeriesMarkers(candles, []);

  const volume = chart.addSeries(LC.HistogramSeries, {
    priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false,
  }, 1);

  chart.panes()[0].setStretchFactor(4);
  chart.panes()[1].setStretchFactor(1);

  function clearChart() {
    candles.setData([]);
    volume.setData([]);
    shade.setBars([]);
    markers.setMarkers([]);
    state.sessionByTime = new Map();
    state.barByTime = new Map();
    state.lastSignature = null;
    state.lastBars = [];
    el("readout").textContent = "";
  }

  function pricePrecision(tick) {
    const text = String(tick);
    return text.includes(".") ? text.split(".")[1].length : 0;
  }

  function candlePoint(b) {
    const point = { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close };
    if (b.provisional) Object.assign(point, { color: PROVISIONAL_COLOR, wickColor: PROVISIONAL_COLOR });
    return point;
  }

  function firstBarAtOrAfter(bars, seconds) {
    const bar = bars.find((b) => b.time >= seconds);
    return bar ? bar.time : null;
  }

  function rollMarkers(payload) {
    const bars = payload.bars;
    const list = [];
    for (const roll of payload.rolls) {
      const time = firstBarAtOrAfter(bars, Date.parse(roll.switch_at_utc) / 1000);
      if (time !== null) list.push({ time, position: "aboveBar", color: "#f0b429", shape: "arrowDown",
        text: `Roll ${roll.from_contract}→${roll.to_contract} (adj ${roll.adjustment_points >= 0 ? "+" : ""}${roll.adjustment_points})` });
    }
    for (const roll of payload.observed_rolls) {
      const time = firstBarAtOrAfter(bars, Date.parse(roll.first_bar_utc) / 1000);
      if (time !== null) list.push({ time, position: "aboveBar", color: "#f0b429", shape: "arrowDown",
        text: `Yahoo roll ${roll.from_contract}→${roll.to_contract}: ~${roll.approx_gap_points} pt jump is NOT a real move` });
    }
    return list;
  }

  function drawBars(payload, keepView) {
    const bars = payload.bars;
    const view = keepView ? chart.timeScale().getVisibleLogicalRange() : null;
    const spec = state.meta.symbols.find((s) => s.symbol === state.symbol);
    candles.applyOptions({
      priceFormat: { type: "price", minMove: spec.tick_size, precision: pricePrecision(spec.tick_size) },
    });
    candles.setData(bars.map(candlePoint));
    volume.setData(bars.map((b) => ({
      time: b.time, value: b.volume,
      color: b.provisional ? PROVISIONAL_COLOR : (b.close >= b.open ? "#26a69a80" : "#ef535080"),
    })));
    shade.setBars(bars);
    markers.setMarkers(rollMarkers(payload));
    state.sessionByTime = new Map(bars.map((b) => [b.time, b.session]));
    state.barByTime = new Map(bars.map((b) => [b.time, b]));

    if (view) {
      chart.timeScale().setVisibleLogicalRange(view);
    } else {
      chart.timeScale().setVisibleLogicalRange({ from: bars.length - INITIAL_VISIBLE_BARS, to: bars.length + 5 });
    }
    state.lastBars = bars;
    showReadout(bars[bars.length - 1]);
  }

  // ---- OHLCV readout -----------------------------------------------------------
  function sessionName(session) {
    return { rth: "RTH", eth: "Overnight", closed: "Closed" }[session] || "";
  }

  function showReadout(bar) {
    if (!bar) { el("readout").textContent = ""; return; }
    const spec = state.meta.symbols.find((s) => s.symbol === state.symbol);
    const digits = pricePrecision(spec.tick_size);
    const direction = bar.close >= bar.open ? "up" : "down";
    const parts = [
      ["", `${state.symbol} ${state.interval}`],
      ["", formatFull(bar.time)],
      ["O", bar.open.toFixed(digits)], ["H", bar.high.toFixed(digits)],
      ["L", bar.low.toFixed(digits)], ["C", bar.close.toFixed(digits)],
      ["V", (bar.volume ?? 0).toLocaleString("en-US")],
      ["", sessionName(bar.session)],
    ];
    if (bar.provisional) parts.push(["", "PROVISIONAL: still forming, built from completed 5m bars"]);
    const root = el("readout");
    root.textContent = "";
    for (const [label, value] of parts) {
      const item = document.createElement("b");
      item.className = label ? direction : "";
      item.textContent = label ? `${label} ${value}` : value;
      root.appendChild(item);
    }
  }

  chart.subscribeCrosshairMove((param) => {
    const bar = param.time !== undefined ? state.barByTime.get(param.time) : null;
    if (!bar) {
      const bars = state.lastBars;
      showReadout(bars && bars.length ? bars[bars.length - 1] : null);
      return;
    }
    showReadout(bar);
  });

  // ---- freshness ---------------------------------------------------------------
  function renderFreshness(f) {
    const badge = el("freshness");
    const banner = el("banner");
    if (f.status === "no_data") {
      badge.className = "badge nodata";
      badge.textContent = "NO DATA";
      return;
    }
    const asOfSeconds = Date.parse(f.data_as_of) / 1000;
    const label = f.status === "fresh" ? "FRESH" : "STALE";
    const marketState = f.market_open ? "market open" : "market closed";
    badge.className = `badge ${f.status}`;
    badge.textContent = `${label} · data as of ${formatFull(asOfSeconds)} · staleness ${Math.round(f.staleness_minutes)} min · ${marketState}`;
    badge.title = f.message;
    if (f.status === "stale") {
      banner.textContent = f.message;
      banner.hidden = false;
    } else if (banner.dataset.kind !== "error") {
      banner.hidden = true;
    }
  }

  async function pollFreshness() {
    if (!state.asOf) return;
    try {
      const query = new URLSearchParams({ symbol: state.symbol, as_of: state.asOf });
      const response = await fetch(`/api/freshness?${query}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      renderFreshness(await response.json());
    } catch (error) {
      const badge = el("freshness");
      badge.className = "badge stale";
      badge.textContent = "UNKNOWN · cannot reach the backend, data on screen may be old";
    }
  }

  function renderQuality(q) {
    let text = `Data check: ${q.present_pct}% of expected bars present (${q.missing} missing`;
    if (q.largest_gap_bars > 1) text += `, longest gap ${q.largest_gap_bars} bars from ${formatFull(Date.parse(q.largest_gap_start) / 1000)}`;
    text += ")";
    if (!q.calendar_covers_range) text += "; holidays before 2026 count as gaps";
    el("quality-info").textContent = text;
  }

  // ---- loading -----------------------------------------------------------------
  function showError(message) {
    const banner = el("banner");
    banner.dataset.kind = "error";
    banner.textContent = message;
    banner.hidden = false;
  }

  function clearError() {
    const banner = el("banner");
    delete banner.dataset.kind;
    banner.hidden = true;
  }

  async function loadBars(isRefresh) {
    const requestId = ++state.requestId;
    const query = new URLSearchParams({
      symbol: state.symbol, interval: state.interval, source: state.source, days: state.days, provisional: "true",
    });
    let payload;
    let failure = null;
    try {
      const response = await fetch(`/api/bars?${query}`);
      payload = await response.json();
      if (!response.ok) failure = payload.message || `Request failed (HTTP ${response.status})`;
    } catch (error) {
      failure = `Cannot reach the backend: ${error.message}`;
    }
    if (requestId !== state.requestId) return;  // a newer selection superseded this one

    if (failure) {
      showError(failure);
      if (!isRefresh) {
        // Never leave another selection's candles under this selection's name.
        clearChart();
        state.asOf = null;
        for (const id of ["continuity", "cache-info", "quality-info"]) el(id).textContent = "";
        renderFreshness({ status: "no_data" });
      } else {
        pollFreshness();
      }
      return;
    }

    clearError();
    const last = payload.bars[payload.bars.length - 1];
    const signature = `${payload.bars.length}:${last.time}:${last.close}:${last.volume}`;
    if (!isRefresh || signature !== state.lastSignature) drawBars(payload, isRefresh);
    state.lastSignature = signature;
    state.asOf = payload.freshness.data_as_of;
    renderFreshness(payload.freshness);
    if (payload.warnings.length) showError(payload.warnings.join(" "));
    el("continuity").textContent = payload.continuity;
    renderQuality(payload.quality);
    const cache = payload.cache;
    el("cache-info").textContent = `Cache: ${cache.days_from_cache}/${cache.days_total} days local, ${cache.provider_calls} provider call(s)`;
  }

  // ---- controls ----------------------------------------------------------------
  function fillRangeOptions() {
    const select = el("range");
    const options = state.meta.lookback_options[state.interval];
    if (!options.includes(state.days)) state.days = state.meta.default_lookback_days[state.interval];
    select.textContent = "";
    for (const days of options) select.add(new Option(days === 1 ? "1 day" : `${days} days`, String(days)));
    select.value = String(state.days);
  }

  function buildControls(meta) {
    const symbolSelect = el("symbol");
    for (const s of meta.symbols) symbolSelect.add(new Option(`${s.symbol} · ${s.name}`, s.symbol));
    symbolSelect.value = state.symbol;
    symbolSelect.addEventListener("change", () => { state.symbol = symbolSelect.value; loadBars(false); });

    const sourceSelect = el("source");
    for (const s of meta.sources) {
      const label = s.name === "yfinance" ? "Yahoo continuous (unadjusted)"
        : s.name === "yfinance-contracts" ? "Yahoo contracts (back-adjusted)" : "Databento (back-adjusted)";
      const option = new Option(s.available ? label : `${label}: not configured`, s.name);
      option.disabled = !s.available;
      option.title = s.problem || "";
      sourceSelect.add(option);
    }
    state.source = meta.default_source;
    sourceSelect.value = state.source;
    sourceSelect.addEventListener("change", () => { state.source = sourceSelect.value; loadBars(false); });

    state.days = meta.default_lookback_days[state.interval];
    fillRangeOptions();
    el("range").addEventListener("change", () => { state.days = Number(el("range").value); loadBars(false); });

    const frames = el("timeframes");
    for (const interval of meta.intervals) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = interval;
      button.setAttribute("aria-pressed", String(interval === state.interval));
      button.addEventListener("click", () => {
        state.interval = interval;
        for (const other of frames.children) other.setAttribute("aria-pressed", String(other === button));
        fillRangeOptions();
        loadBars(false);
      });
      frames.appendChild(button);
    }

    const zoneSelect = el("timezone");
    zoneSelect.addEventListener("change", () => {
      state.timezone = zoneSelect.value;
      chart.applyOptions({ localization: { timeFormatter: formatFull }, timeScale: { tickMarkFormatter: tickLabel } });
      const bars = state.lastBars;
      if (bars && bars.length) showReadout(bars[bars.length - 1]);
      pollFreshness();
    });
  }

  async function start() {
    try {
      const response = await fetch("/api/meta");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.meta = await response.json();
    } catch (error) {
      showError(`Cannot reach the backend: ${error.message}`);
      return;
    }
    buildControls(state.meta);
    await loadBars(false);
    setInterval(pollFreshness, FRESHNESS_POLL_MS);
    setInterval(() => loadBars(true), BARS_POLL_MS);
  }

  start();
})();
