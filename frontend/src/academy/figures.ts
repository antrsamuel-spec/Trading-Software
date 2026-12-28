/**
 * Academy diagrams (D-090) as SVG text. Colours come from class names: the app maps them to
 * the theme's CSS variables (styles.css, .figure), the Obsidian export embeds fixed colours
 * (FIGURE_STYLE). No imports: also used by the note generator under Node.
 *
 * Classes: t text, tm muted text, fu/fd/fa/fo/fn fill up/down/accent/orange/neutral,
 * fs raised surface, su/sd/sa/so/sn/sg/st stroke up/down/accent/orange/neutral/grid/text.
 */

export interface Figure { title: string; svg: string }

const W = 560;

function svg(height: number, body: string, width = W): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img">${body}</svg>`;
}
const text = (x: number, y: number, s: string, cls = "t", anchor = "start", size = 11) =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}" font-size="${size}">${s}</text>`;
const lineEl = (x1: number, y1: number, x2: number, y2: number, cls = "sg", extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" ${extra}/>`;
const rect = (x: number, y: number, w: number, h: number, cls: string, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}" ${extra}/>`;

/** A candle: x centre, prices as y coordinates (smaller y = higher price). */
function candle(x: number, open: number, high: number, low: number, close: number, w = 12): string {
  const up = close <= open;
  const cls = up ? "fu" : "fd";
  const top = Math.min(open, close), h = Math.max(2, Math.abs(open - close));
  return lineEl(x, high, x, low, up ? "su" : "sd", 'stroke-width="1.5"') + rect(x - w / 2, top, w, h, cls, 'rx="1"');
}

function path(points: [number, number][], cls: string, extra = ""): string {
  return `<path d="M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")}" class="${cls}" fill="none" ${extra}/>`;
}

function wave(n: number, x0: number, x1: number, f: (t: number) => number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [x0 + (x1 - x0) * t, f(t)] as [number, number];
  });
}

/** Names of lines with a piece of each: colours differ between the themes, so no text names one. */
const legend = (x: number, y: number, items: [cls: string, label: string, dash?: boolean][], size = 11): string => {
  let at = x, out = "";
  for (const [cls, label, dash] of items) { out += lineEl(at, y - 4, at + 20, y - 4, cls, `stroke-width="2.4"${dash ? ' stroke-dasharray="5 3"' : ""}`) + text(at + 26, y, label, "t", "start", size); at += 46 + label.length * size * 0.6; }
  return out;
};

/** Random numbers from 0 to 1 that are the same in every drawing. */
const noise = (seed: number): (() => number) => { let s = seed; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; };

const leader = (x1: number, y: number, x2: number, label: string, anchor: "start" | "end") =>
  lineEl(x1, y, x2, y, "sn", 'stroke-dasharray="3 3"') + text(anchor === "end" ? x2 - 6 : x2 + 6, y + 4, label, "t", anchor);

export const FIGURES: Record<string, Figure> = {
  candle: {
    title: "Anatomy of a candlestick",
    svg: svg(250,
      candle(170, 165, 30, 205, 75, 46) +
      leader(147, 30, 100, "High", "end") + leader(147, 75, 100, "Close", "end") +
      leader(147, 165, 100, "Open", "end") + leader(147, 205, 100, "Low", "end") +
      text(205, 125, "Body", "tm") + text(180, 52, "Upper wick", "tm") + text(180, 190, "Lower wick", "tm") +
      text(170, 236, "Rising: close above open", "t", "middle") +
      candle(420, 70, 40, 200, 155, 46) +
      leader(443, 40, 490, "High", "start") + leader(443, 70, 490, "Open", "start") +
      leader(443, 155, 490, "Close", "start") + leader(443, 200, 490, "Low", "start") +
      text(420, 236, "Falling: close below open", "t", "middle")),
  },
  ticks: {
    title: "Ticks and points on Bitcoin's perpetual",
    svg: svg(230,
      [0, 1, 2, 3, 4].map((k) => {
        const y = 190 - k * 36;
        return lineEl(150, y, 330, y, k === 0 || k === 4 ? "sa" : "sg", 'stroke-width="1.2"') +
          text(140, y + 4, (60000 + k * 0.25).toFixed(2), k === 0 || k === 4 ? "t" : "tm", "end");
      }).join("") +
      `<path d="M345,190 h10 v-36 h-10" class="so" fill="none"/>` + text(362, 176, "a step in the orderbook = $0.25 here", "t") +
      `<path d="M345,190 h40 v-144 h-40" class="sa" fill="none" stroke-width="1.4"/>` + text(392, 122, "4 steps = $1 = 1 point", "t") +
      text(392, 138, "worth $1 per coin held", "tm") + text(150, 222, "BTC's real tick is $0.10: ten ticks to a point", "tm")),
  },
  timeframes: {
    title: "Twelve 5-minute candles make one 1-hour candle",
    svg: svg(230,
      [[150, 140, 160, 120], [120, 110, 150, 135], [135, 100, 145, 105], [105, 95, 125, 118], [118, 90, 122, 96], [96, 70, 110, 80],
       [80, 75, 120, 112], [112, 105, 140, 132], [132, 100, 150, 104], [104, 85, 115, 88], [88, 60, 95, 70], [70, 58, 100, 90]]
        .map(([o, h, l, c], i) => candle(40 + i * 20, o!, h!, l!, c!, 10)).join("") +
      text(150, 205, "12 × 5-minute bars", "tm", "middle") +
      `<path d="M300,120 h50" class="sa" stroke-width="1.5" marker-end="url(#arrow)"/>` +
      `<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="fa"/></marker></defs>` +
      candle(420, 150, 58, 160, 90, 36) +
      leader(440, 150, 470, "Open = first open", "start") + leader(440, 58, 470, "High = highest high", "start") +
      leader(440, 160, 470, "Low = lowest low", "start") + leader(440, 90, 470, "Close = last close", "start") +
      text(420, 205, "1 × 1-hour bar", "tm", "middle")),
  },
  sessions: {
    title: "A CME trading day in Chicago time",
    svg: svg(170,
      rect(20, 60, 186, 44, "fa", 'fill-opacity="0.08"') + rect(206, 60, 168, 44, "fa", 'fill-opacity="0.35"') +
      rect(374, 60, 26, 44, "fa", 'fill-opacity="0.08"') + rect(400, 60, 26, 44, "fn", 'fill-opacity="0.35"') +
      rect(426, 60, 114, 44, "fa", 'fill-opacity="0.08"') +
      text(113, 87, "Overnight (ETH)", "t", "middle") + text(290, 87, "Regular hours (RTH)", "t", "middle") +
      text(413, 52, "break", "tm", "middle") + text(483, 87, "next day's ETH", "tm", "middle") +
      [["17:00", 20], ["08:30", 206], ["15:00", 374], ["16:00", 400], ["17:00", 426]].map(([s, x]) =>
        lineEl(x as number, 56, x as number, 112, "sn") + text(x as number, 128, s as string, "tm", "middle")).join("") +
      text(20, 30, "Trading day = 17:00 the evening before → 16:00", "t") +
      text(20, 156, "Crypto: no sessions at all, it trades every minute of every day", "tm")),
  },
  orderbook: {
    title: "The order book and an aggressive buyer",
    svg: svg(260,
      text(120, 20, "Bids (want to buy)", "tm", "middle") + text(300, 20, "Price", "tm", "middle") + text(470, 20, "Asks (want to sell)", "tm", "middle") +
      [[100.4, 0, 14], [100.35, 0, 9], [100.3, 0, 22], [100.25, 0, 6], [100.2, 18, 0], [100.15, 25, 0], [100.1, 11, 0], [100.05, 30, 0]]
        .map(([p, bid, ask], i) => {
          const y = 34 + i * 26;
          return (bid ? rect(200 - bid! * 4, y, bid! * 4, 18, "fu", 'fill-opacity="0.45"') + text(196, y + 13, String(bid), "t", "end") : "") +
            (ask ? rect(400, y, ask! * 4, 18, "fd", 'fill-opacity="0.45"') + text(404, y + 13, String(ask), "t") : "") +
            text(300, y + 13, p!.toFixed(2), p === 100.25 || p === 100.2 ? "t" : "tm", "middle");
        }).join("") +
      rect(392, 110, 70, 22, "sa", 'fill="none" stroke-width="1.5"') +
      text(300, 236, "Spread: best bid 100.20, best ask 100.25", "tm", "middle") +
      text(300, 254, "A market BUY order takes the 6 offered at 100.25: counted as ASK volume", "t", "middle")),
  },
  footprint: {
    title: "One footprint bar: bid × ask per price",
    svg: svg(270, (() => {
      const rows = [[101.0, 2, 15], [100.5, 4, 38], [100.0, 9, 41], [99.5, 12, 20], [99.0, 35, 28], [98.5, 18, 6]];
      let out = "";
      rows.forEach(([p, bid, ask], i) => {
        const y = 20 + i * 34;
        const buy = ask! > bid!;
        out += rect(170, y, 160, 30, buy ? "fu" : "fd", `fill-opacity="${0.12 + 0.5 * Math.abs(ask! - bid!) / 40}"`);
        out += text(160, y + 19, p!.toFixed(1), "tm", "end") + text(250, y + 19, `${bid} × ${ask}`, "t", "middle", 12);
        if (p === 99.0) out += rect(170, y, 160, 30, "sa", 'fill="none" stroke-width="2"');
      });
      out += text(345, 39, "← 15 ≥ 3 × 4: buy imbalance", "tm") + text(345, 73, "← 38 ≥ 3 × 9: buy imbalance", "tm") +
        text(345, 107, "← 41 ≥ 3 × 12: buy imbalance", "tm") + text(345, 175, "← point of control (most volume)", "t");
      out += `<path d="M335,25 v88" class="su" stroke-width="3"/>` + text(345, 128, "3 in a row = stacked", "t", "start", 10);
      out += text(250, 236, "bid = sold by aggressive sellers · ask = bought by aggressive buyers", "tm", "middle");
      out += text(250, 256, "Delta = total ask − total bid = 148 − 80 = +68", "t", "middle");
      return out;
    })()),
  },
  "volume-profile": {
    title: "A volume profile: how much was traded at each price",
    svg: svg(250, (() => {
      const rows = [3, 6, 14, 29, 26, 9, 4, 6, 13, 18, 11, 5], tags: Record<number, string> = { 3: "point of control", 6: "low volume: crossed quickly", 9: "a second, smaller node" };
      let out = text(20, 16, "Volume at each price (thousand coins)", "tm") + text(400, 16, "The candles", "tm");
      rows.forEach((v, i) => {
        const y = 26 + i * 17, node = i === 3 || i === 4 || i === 9;
        out += rect(20, y, v * 5, 14, node ? "fa" : "fn", `fill-opacity="${i === 3 ? 0.8 : node ? 0.5 : 0.35}"`) + text(24, y + 11, String(v), "t", "start", 10);
        if (tags[i]) out += text(28 + v * 5, y + 11, `← ${tags[i]}`, "tm", "start", 10);
      });
      out += rect(330, 77, 210, 31, "fa", 'fill-opacity="0.12"') + rect(330, 179, 210, 14, "fa", 'fill-opacity="0.12"');
      [[182, 178, 200, 194], [194, 184, 204, 186], [186, 176, 196, 180], [180, 104, 184, 108], [108, 78, 112, 84], [84, 74, 100, 98], [98, 80, 106, 88], [88, 60, 96, 92], [92, 82, 104, 96], [96, 34, 98, 44], [44, 30, 90, 86], [86, 78, 100, 92]]
        .forEach(([o, h, l, c], i) => { out += candle(342 + i * 17, o!, h!, l!, c!, 10); });
      return out + text(280, 246, "Long bar: much was traded here. Short bar: the price only passed through.", "t", "middle");
    })()),
  },
  absorption: {
    title: "Heavy selling at the low, absorbed",
    svg: svg(250, (() => {
      const rows = [["101.0", 3, 9], ["100.5", 5, 14], ["100.0", 6, 11], ["99.5", 8, 9], ["99.0", 22, 6], ["98.5", 62, 8]] as const;
      let out = text(150, 16, "sold × bought", "tm", "middle") + candle(70, 150, 28, 214, 42, 16) + text(70, 243, "closes near its high", "tm", "middle", 10);
      rows.forEach(([p, bid, ask], i) => {
        const y = 24 + i * 33, heavy = i > 3;
        out += rect(105, y, 90, 29, bid > ask ? "fd" : "fu", `fill-opacity="${heavy ? 0.2 + bid / 160 : 0.15}"`) + text(150, y + 19, `${bid} × ${ask}`, "t", "middle", 12) + text(203, y + 19, p, "tm", "start", 10);
      });
      out += `<path d="M242,160 h8 v55 h-8" class="sn" stroke-width="1.5"/>` + text(260, 168, "84 sold here, usually 21: 4.0 times", "t") + text(260, 186, "only 14 bought: 6 to 1", "t") + text(260, 204, "and the price did not stay down", "t");
      return out + text(260, 60, "Little selling up here: the price", "tm") + text(260, 76, "came back without a fight", "tm") + `<circle cx="70" cy="222" r="5" class="su" stroke-width="2"/>`;
    })()),
  },
  delta: {
    title: "Delta per bar and cumulative delta",
    svg: svg(240, (() => {
      const d = [40, 25, -10, 30, 15, -35, -20, -30, 10, -25];
      let cum = 0, out = "";
      const pts: [number, number][] = [];
      d.forEach((v, i) => {
        const x = 60 + i * 48;
        out += rect(x - 12, v >= 0 ? 120 - v : 120, 24, Math.abs(v), v >= 0 ? "fu" : "fd", 'fill-opacity="0.75"');
        cum += v;
        pts.push([x, 200 - cum * 0.8]);
      });
      out += lineEl(30, 120, 540, 120, "sg");
      out += path(pts, "so", 'stroke-width="2"');
      out += text(30, 24, "Bars: delta (green = buyers won the bar, red = sellers)", "t");
      out += text(30, 230, "Line: cumulative delta, the running total of all bars", "tm");
      return out;
    })()),
  },
  rr: {
    title: "Stop, target and R",
    svg: svg(250,
      rect(80, 40, 300, 100, "fu", 'fill-opacity="0.16"') + rect(80, 140, 300, 50, "fd", 'fill-opacity="0.2"') +
      lineEl(80, 40, 380, 40, "su", 'stroke-width="1.5"') + lineEl(80, 140, 380, 140, "sa", 'stroke-width="1.5"') + lineEl(80, 190, 380, 190, "sd", 'stroke-width="1.5"') +
      text(390, 44, "Target  +2R", "t") + text(390, 144, "Entry", "t") + text(390, 194, "Stop  −1R", "t") +
      text(230, 95, "reward = 2 × risk", "t", "middle") + text(230, 170, "risk = 1R", "t", "middle") +
      text(80, 226, "R = the distance from entry to stop. Results in R compare trades of any size.", "tm")),
  },
  costs: {
    title: "What one round trip costs on Bitcoin",
    svg: svg(190,
      rect(40, 50, 150, 40, "fo", 'fill-opacity="0.6"') + rect(190, 50, 30, 40, "fd", 'fill-opacity="0.45"') +
      rect(220, 50, 30, 40, "fd", 'fill-opacity="0.45"') + rect(250, 50, 150, 40, "fo", 'fill-opacity="0.6"') + rect(400, 50, 100, 40, "fn", 'fill-opacity="0.35"') +
      text(115, 75, "0.05% = $30", "t", "middle") + text(220, 75, "2 ticks", "t", "middle") +
      text(325, 75, "0.05% = $30", "t", "middle") + text(450, 75, "≈ $60.20", "t", "middle") +
      text(115, 112, "commission in", "tm", "middle") + text(220, 112, "slippage", "tm", "middle") + text(325, 112, "commission out", "tm", "middle") +
      text(40, 30, "Per coin at $60,000: the price must move about 0.1% to break even", "t") +
      text(40, 160, "On thin coins slippage is often several ticks: raise it in the backtest", "tm")),
  },
  drawdown: {
    title: "Drawdown on an equity curve",
    svg: svg(240, (() => {
      const pts = wave(60, 40, 520, (t) => 190 - 120 * t - 26 * Math.sin(t * 14) - (t > 0.45 && t < 0.72 ? 70 * Math.sin((t - 0.45) / 0.27 * Math.PI) : 0));
      let peak = Infinity;
      const max = pts.map(([x, y]) => { peak = Math.min(peak, y); return [x, peak] as [number, number]; });
      const area = `<path d="M${pts.map(([x, y]) => `${x},${y}`).join(" L")} L${[...max].reverse().map(([x, y]) => `${x},${y}`).join(" L")} z" class="fd" fill-opacity="0.18"/>`;
      return area + path(max, "sn", 'stroke-dasharray="4 3"') + path(pts, "sa", 'stroke-width="2"') +
        text(40, 24, "Purple: account value. Dashed: its highest point so far.", "t") +
        text(40, 228, "Red: the drawdown, how far below its best the account was", "tm");
    })()),
  },
  lookahead: {
    title: "Decide at the close, fill at the next open",
    svg: svg(220,
      candle(150, 140, 60, 160, 80, 34) + candle(250, 95, 50, 120, 60, 34) +
      text(150, 186, "bar t", "tm", "middle") + text(250, 186, "bar t + 1", "tm", "middle") +
      `<circle cx="150" cy="80" r="6" class="fa"/>` + text(60, 30, "Signal known at the CLOSE of bar t", "t") +
      lineEl(150, 74, 150, 38, "sa") +
      `<circle cx="250" cy="95" r="6" class="fu"/>` + text(300, 99, "Earliest honest fill: OPEN of bar t + 1", "t") +
      `<path d="M150,80 L250,95" class="sa" stroke-dasharray="4 3" fill="none"/>` +
      text(300, 140, "Filling at the close of bar t would use a price", "tm") + text(300, 156, "that was already gone when you knew: look-ahead", "tm")),
  },
  split: {
    title: "In-sample, out-of-sample and walk-forward",
    svg: svg(250,
      rect(30, 30, 340, 30, "fa", 'fill-opacity="0.4"') + rect(370, 30, 160, 30, "fu", 'fill-opacity="0.45"') +
      text(200, 50, "in-sample: choose settings here", "t", "middle") + text(450, 50, "out-of-sample: the exam", "t", "middle") +
      text(30, 22, "Simple split", "tm") + text(30, 98, "Walk-forward: choose, test, step forward, repeat", "tm") +
      [0, 1, 2, 3].map((k) => {
        const y = 108 + k * 30, x = 30 + k * 80;
        return rect(x, y, 240, 22, "fa", 'fill-opacity="0.3"') + rect(x + 240, y, 80, 22, "fu", 'fill-opacity="0.45"') +
          text(x + 120, y + 15, `choose ${k + 1}`, "t", "middle") + text(x + 280, y + 15, `test ${k + 1}`, "t", "middle");
      }).join("") + text(30, 238, "Only the green parts count as evidence.", "tm")),
  },
  bootstrap: {
    title: "The same trades, re-drawn many times",
    svg: svg(240, (() => {
      let out = "";
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < 24; k++) {
        let y = 170;
        const pts: [number, number][] = [[40, 170]];
        for (let i = 1; i <= 30; i++) { y -= (rnd() - 0.42) * 16; pts.push([40 + i * 16, y]); }
        out += path(pts, "sn", 'stroke-opacity="0.35"');
      }
      out += path(wave(31, 40, 520, (t) => 170 - 90 * t - 8 * Math.sin(t * 20)), "sa", 'stroke-width="2.2"');
      out += lineEl(40, 170, 520, 170, "sg", 'stroke-dasharray="3 3"');
      return out + text(40, 24, "Purple: the backtest. Grey: the same trades in random draws.", "t") +
        text(40, 228, "If many grey paths end below the dashed start line, luck mattered a lot", "tm");
    })()),
  },
  gamma: {
    title: "Estimated gamma by strike",
    svg: svg(270, (() => {
      const strikes = [[105, 4, 30], [100, 10, 62], [95, 14, 34], [90, 28, 18], [85, 55, 8], [80, 22, 3]];
      let out = lineEl(280, 20, 280, 228, "sg");
      strikes.forEach(([k, put, call], i) => {
        const y = 28 + i * 34;
        out += rect(280 - put! * 3, y, put! * 3, 22, "fd", 'fill-opacity="0.6"') + rect(280, y, call! * 3, 22, "fu", 'fill-opacity="0.6"');
        out += text(20, y + 15, `strike ${k}`, "tm");
      });
      out += text(472, 77, "call wall", "t") + text(197, 160, "put wall", "t", "middle");
      out += lineEl(150, 125, 520, 125, "so", 'stroke-dasharray="5 4" stroke-width="1.5"') + text(470, 120, "zero gamma", "t");
      return out + text(280, 252, "red: put gamma · green: call gamma · ESTIMATES (dealer side assumed)", "tm", "middle");
    })()),
  },
  ma: {
    title: "A fast and a slow moving average",
    svg: svg(230, (() => {
      const price = (t: number) => 120 + 60 * Math.sin(t * 6) - 30 * t + 10 * Math.sin(t * 31);
      const pts = wave(90, 30, 530, price);
      const avg = (n: number) => pts.map((_, i) => {
        const s = pts.slice(Math.max(0, i - n + 1), i + 1);
        return [pts[i]![0], s.reduce((a, p) => a + p[1], 0) / s.length] as [number, number];
      });
      return path(pts, "sn", 'stroke-width="1"') + path(avg(8), "sa", 'stroke-width="2"') + path(avg(22), "so", 'stroke-width="2"') +
        legend(30, 22, [["sn", "price"], ["sa", "fast average"], ["so", "slow average"]]) +
        text(30, 222, "A crossover is where the two averages pass through each other", "tm");
    })()),
  },
  bands: {
    title: "Bollinger Bands widen and narrow",
    svg: svg(230, (() => {
      const vol = (t: number) => 14 + 40 * Math.abs(Math.sin(t * 3.2));
      const mid = (t: number) => 115 - 20 * Math.sin(t * 2.4);
      const up = wave(80, 30, 530, (t) => mid(t) - vol(t)), lo = wave(80, 30, 530, (t) => mid(t) + vol(t));
      const area = `<path d="M${up.map(([x, y]) => `${x},${y}`).join(" L")} L${[...lo].reverse().map(([x, y]) => `${x},${y}`).join(" L")} z" class="fo" fill-opacity="0.08"/>`;
      return area + path(up, "so", 'stroke-dasharray="4 3"') + path(lo, "so", 'stroke-dasharray="4 3"') + path(wave(80, 30, 530, mid), "sa", 'stroke-width="1.8"') +
        text(30, 222, "Narrow bands: a quiet market. Wide bands: a volatile one.", "tm");
    })()),
  },
  structure: {
    title: "Trend structure: higher highs and higher lows",
    svg: svg(230, (() => {
      const pts: [number, number][] = [[40, 190], [110, 120], [160, 160], [250, 80], [300, 125], [390, 45], [440, 95], [520, 60]];
      const labels = ["", "HH", "HL", "HH", "HL", "HH", "HL", ""];
      return path(pts, "sa", 'stroke-width="2"') + pts.map(([x, y], i) => labels[i] ?
        `<circle cx="${x}" cy="${y}" r="4" class="${labels[i] === "HH" ? "fu" : "fa"}"/>` + text(x, labels[i] === "HH" ? y - 10 : y + 20, labels[i]!, "t", "middle") : "").join("") +
        text(40, 222, "Uptrend: each high beats the last, each low stays above the last", "tm");
    })()),
  },
  correlation: {
    title: "Two strategies and their combination",
    svg: svg(230, (() => {
      const a = wave(60, 30, 530, (t) => 160 - 80 * t - 30 * Math.sin(t * 9));
      const b = wave(60, 30, 530, (t) => 160 - 80 * t + 30 * Math.sin(t * 9 + 0.6));
      const c = a.map(([x, y], i) => [x, (y + b[i]![1]) / 2] as [number, number]);
      return path(a, "sn", 'stroke-width="1.3"') + path(b, "so", 'stroke-width="1.3"') + path(c, "sa", 'stroke-width="2.4"') +
        legend(30, 22, [["sn", "one leg"], ["so", "the other"], ["sa", "half of each"]]) +
        text(30, 222, "Low correlation is what makes the combined line smoother", "tm");
    })()),
  },
  funding: {
    title: "Funding on a perpetual future",
    svg: svg(220,
      rect(40, 70, 170, 70, "fu", 'fill-opacity="0.2" rx="8"') + rect(350, 70, 170, 70, "fd", 'fill-opacity="0.2" rx="8"') +
      text(125, 100, "Longs", "t", "middle", 14) + text(125, 120, "(bet on a rise)", "tm", "middle") +
      text(435, 100, "Shorts", "t", "middle", 14) + text(435, 120, "(bet on a fall)", "tm", "middle") +
      `<path d="M215,95 h125" class="sa" stroke-width="2" marker-end="url(#arrowf)"/>` +
      `<defs><marker id="arrowf" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="fa"/></marker></defs>` +
      text(280, 86, "positive funding", "t", "middle") + text(280, 116, "paid every 8 hours", "tm", "middle") +
      text(40, 36, "Perpetual above the spot price → longs pay shorts", "t") +
      text(40, 190, "Persistently high funding = a crowded long side; negative = crowded shorts", "tm")),
  },
  buckets: {
    title: "Signal lab: what followed each bucket",
    svg: svg(250, (() => {
      const ins = [-14, -6, 1, 7, 16], oos = [-9, -2, 2, 3, 8];
      let out = lineEl(40, 130, 530, 130, "sg");
      ins.forEach((v, i) => {
        const x = 70 + i * 95;
        out += rect(x, v >= 0 ? 130 - v * 5 : 130, 26, Math.abs(v) * 5, "fa", 'fill-opacity="0.7"');
        out += rect(x + 30, oos[i]! >= 0 ? 130 - oos[i]! * 5 : 130, 26, Math.abs(oos[i]!) * 5, "fu", 'fill-opacity="0.7"');
        out += text(x + 28, 228, `bucket ${i + 1}`, "tm", "middle");
      });
      return out + text(40, 24, "Average return after each fifth of the signal's values (lowest → highest)", "t") +
        text(40, 246, "purple: in-sample · green: out-of-sample; same shape in both = a sign of something real", "tm");
    })()),
  },
  stages: {
    title: "The builder's stages, top to bottom",
    svg: svg(150, ["When to trade", "Long entry", "Short entry", "Exit rules", "Stops & targets", "Sizing", "Risk limits"].map((s, i) => {
      const x = 14 + i * 78;
      return rect(x, 50, 70, 46, "fa", 'fill-opacity="0.14" rx="6"') + rect(x, 50, 70, 46, "sa", 'fill="none" rx="6"') +
        s.split(" ").map((w, k, a) => text(x + 35, 73 + (k - (a.length - 1) / 2) * 13, w, "t", "middle", 10)).join("") +
        (i < 6 ? `<path d="M${x + 70},73 h8" class="sa"/>` : "");
    }).join("") + text(14, 30, "Each stage holds any number of rules: ALL must hold, or ANY one", "t") +
      text(14, 130, "Then: save, backtest, optimise", "tm")),
  },
  rolls: {
    title: "A contract roll: raw versus back-adjusted",
    svg: svg(240,
      path(wave(30, 40, 280, (t) => 150 - 30 * t - 8 * Math.sin(t * 12)), "sn", 'stroke-width="1.8"') +
      path(wave(30, 280, 520, (t) => 90 - 30 * t - 8 * Math.sin(t * 12 + 2)), "so", 'stroke-width="1.8"') +
      lineEl(280, 120, 280, 90, "sd", 'stroke-width="2" stroke-dasharray="3 2"') + text(290, 110, "fake jump", "t") +
      path(wave(30, 40, 280, (t) => 120 - 30 * t - 8 * Math.sin(t * 12)), "sa", 'stroke-width="1.5" stroke-dasharray="5 3"') +
      legend(40, 24, [["sn", "old contract"], ["so", "new contract (trades higher)"]]) +
      legend(40, 208, [["sa", "old prices shifted by the difference (back-adjusted)", true]]) +
      text(40, 226, "Glued without adjusting, the chart shows a move nobody experienced", "tm")),
  },
  // ---- options, rates and the world (D-144)
  "strike-ladder": {
    title: "Gamma, strike by strike",
    svg: svg(300, (() => {
      const rows: [number, number, number][] = [[53, 30, 4], [52, 82, 8], [51, 60, 14], [50, 52, 58], [49, 44, 20], [48, 34, 22], [47, 12, 26], [46, 8, 40], [45, 6, 62]], tags: Record<number, string> = { 52: "C1", 51: "C2", 50: "C3", 45: "P1", 46: "P3" };
      const x = 285, k = 1.55;
      let out = text(20, 16, "Strike", "tm") + text(x - 8, 16, "drives the price", "tm", "end") + text(x + 8, 16, "calms the price", "tm") + lineEl(x, 24, x, 268, "sg");
      rows.forEach(([s, call, put], i) => {
        const y = 28 + i * 27, net = call - put;
        out += text(20, y + 14, `${s},000`, "t") + (tags[s] ? text(72, y + 14, s === 50 ? "C3 P2" : tags[s]!, "tm") : "");
        out += rect(x, y + 3, call * k, 14, "fu", 'fill-opacity="0.22"') + rect(x - put * k, y + 3, put * k, 14, "fd", 'fill-opacity="0.22"');
        out += rect(net > 0 ? x : x + net * k, y + 5, Math.abs(net) * k, 10, net > 0 ? "fu" : "fd", 'fill-opacity="0.85" rx="2"');
      });
      out += lineEl(20, 135.5, 470, 135.5, "st", 'stroke-width="1.5"') + text(476, 139, "price now", "t");
      out += lineEl(20, 189.5, 470, 189.5, "sa", 'stroke-width="1.5" stroke-dasharray="5 4"') + text(476, 193, "zero gamma", "t");
      return out + text(280, 288, "Pale: calls and puts. Solid: their sum. C1, P1: the largest call and put strike", "tm", "middle");
    })()),
  },
  "max-pain": {
    title: "What all options of one expiry pay out together",
    svg: svg(240, (() => {
      const pay = (p: number) => 300 * Math.max(p - 40, 0) + 500 * Math.max(p - 44, 0) + 200 * Math.max(44 - p, 0), x = (p: number) => 60 + (p - 36) * 38, y = (v: number) => 195 - v / 4400 * 165;
      let out = [0, 1000, 2000, 3000, 4000].map((v) => lineEl(60, y(v), 520, y(v), "sg", 'stroke-opacity="0.35"') + text(54, y(v) + 4, v ? `${v / 1000}M` : "0", "tm", "end")).join("");
      out += path([36, 40, 44, 48].map((p) => [x(p), y(pay(p))]), "sa", 'stroke-width="2.2" stroke-linejoin="round"');
      for (const p of [36, 38, 40, 42, 44, 46, 48]) out += text(x(p), 212, `${p},000`, p === 40 ? "t" : "tm", "middle");
      out += `<circle cx="${x(40)}" cy="${y(800)}" r="5" class="fa"/>` + text(x(40), y(800) - 14, "max pain: 0.8M", "t", "middle") + text(x(46.4), y(pay(46.4)) + 24, "the calls pay", "tm") + text(x(36.6), y(pay(36)) - 8, "the puts pay", "tm");
      return out + text(290, 233, "Open: 300 calls at 40,000, 500 calls and 200 puts at 44,000", "tm", "middle");
    })()),
  },
  "gamma-strips": {
    title: "The gamma field: strikes as strips, time from left to right",
    svg: svg(250, (() => {
      const n = 14, w = 420 / n, strips: [number, (t: number) => number][] = [[40, (t) => 0.25 + 0.5 * t], [75, (t) => 0.75 - 0.2 * t], [110, (t) => 0.35 + 0.1 * Math.sin(t * 5)], [145, (t) => -0.1 - 0.15 * t], [180, (t) => -0.35 - 0.3 * t]];
      let out = "";
      for (const [y, f] of strips) for (let k = 0; k < n; k++) { const v = f(k / (n - 1)); out += rect(40 + k * w, y - 8, w + 0.5, 16, v > 0 ? "fu" : "fd", `fill-opacity="${(Math.abs(v) * 0.75).toFixed(2)}"`); }
      out += path(wave(60, 40, 460, (t) => 128 - 52 * Math.sin(t * 2.6) + 9 * Math.sin(t * 19) + 52 * t * t), "st", 'stroke-width="2"');
      out += path([[40, 75], [280, 75], [280, 40], [460, 40]], "su", 'stroke-width="1.6"') + path(wave(20, 40, 460, (t) => 133 - 6 * t), "sa", 'stroke-width="1.8" stroke-dasharray="6 4"') + path([[40, 180], [460, 180]], "sd", 'stroke-width="1.6"');
      out += text(468, 44, "call wall", "t") + text(468, 131, "zero", "t") + text(468, 143, "gamma", "t") + text(468, 184, "put wall", "t") + text(40, 222, "earlier", "tm") + text(460, 222, "now", "tm", "end");
      return out + text(280, 242, "Green calms, red drives. The line that winds through is the price", "tm", "middle");
    })()),
  },
  "vanna-charm": {
    title: "Why time and volatility change a hedge",
    svg: svg(250, (() => {
      const s = (x: number, w: number) => 200 - 165 / (1 + Math.exp(-(x - 300) / w)), at = 250, long = s(at, 60), short = s(at, 21);
      let out = lineEl(50, 200, 520, 200, "sg") + lineEl(50, 35, 520, 35, "sg", 'stroke-opacity="0.4"') + text(44, 204, "0", "tm", "end") + text(44, 39, "1", "tm", "end") + text(50, 22, "Delta of a call: coins that hedge one option", "tm");
      out += path(wave(70, 50, 520, (t) => s(50 + 470 * t, 60)), "sa", 'stroke-width="2.2"') + path(wave(70, 50, 520, (t) => s(50 + 470 * t, 21)), "so", 'stroke-width="2.2"');
      out += lineEl(300, 35, 300, 200, "sn", 'stroke-dasharray="3 4"') + text(300, 216, "strike", "tm", "middle") + lineEl(at, 60, at, 200, "st", 'stroke-dasharray="3 4"') + text(at, 216, "price", "t", "middle");
      out += `<circle cx="${at}" cy="${long.toFixed(1)}" r="4.5" class="fa"/><circle cx="${at}" cy="${short.toFixed(1)}" r="4.5" class="fo"/>` + text(at - 10, long + 1, "0.30", "t", "end") + text(at - 10, short - 4, "0.08", "t", "end");
      out += legend(330, 112, [["sa", "a week left,"]]) + text(356, 126, "or high volatility", "tm") + legend(330, 150, [["so", "a day left,"]]) + text(356, 164, "or low volatility", "tm");
      return out + text(280, 240, "The price stays where it is, and still the hedge shrinks from 0.30 to 0.08 coins", "tm", "middle");
    })()),
  },
  "premium-dial": {
    title: "Four kinds of trades, two directions",
    svg: svg(200, (() => {
      const cell = (x: number, y: number, name: string, up: boolean, money: string) => rect(x, y, 150, 56, up ? "fu" : "fd", 'fill-opacity="0.2" rx="6"') + rect(x, y, 5, 56, up ? "fu" : "fd", 'rx="2"') + text(x + 16, y + 23, name, "t", "start", 12) + text(x + 16, y + 42, money, "tm") + text(x + 138, y + 42, up ? "↑" : "↓", "t", "end", 13);
      return cell(30, 30, "Call bought", true, "400,000 $") + cell(190, 30, "Call sold", false, "250,000 $") + cell(30, 96, "Put sold", true, "100,000 $") + cell(190, 96, "Put bought", false, "250,000 $") +
        text(372, 54, "Gains from a rise:", "tm") + text(372, 72, "400 + 100 = 500", "t", "start", 12) + text(372, 98, "All premium:", "tm") + text(372, 116, "1,000", "t", "start", 12) + text(372, 142, "Dial: 500 ÷ 1,000 =", "tm") + text(512, 142, "50", "t", "start", 13) +
        text(280, 186, "The arrow: where the price must go for this trade to gain", "tm", "middle");
    })()),
  },
  "gamma-curve": {
    title: "Net gamma if the price were somewhere else",
    svg: svg(250, (() => {
      const f = (t: number) => 120 + 70 * Math.exp(-(((t - 0.22) / 0.16) ** 2)) - 78 * Math.exp(-(((t - 0.68) / 0.2) ** 2)), g = (t: number) => 120 + 52 * Math.exp(-(((t - 0.22) / 0.2) ** 2)) - 26 * Math.exp(-(((t - 0.74) / 0.24) ** 2));
      const pts = wave(90, 50, 510, f), cross = pts.find(([, y], k) => k > 20 && y < 120)![0], now = 50 + 460 * 0.62;
      let out = lineEl(50, 120, 510, 120, "sg") + text(44, 124, "0", "tm", "end") + text(50, 24, "calms the price", "tm") + text(50, 214, "drives the price", "tm");
      out += path(wave(90, 50, 510, g), "so", 'stroke-width="2" stroke-dasharray="6 4"') + path(pts, "sa", 'stroke-width="2.4"');
      out += `<circle cx="${cross.toFixed(1)}" cy="120" r="4.5" class="fa"/>` + text(cross - 8, 110, "zero gamma", "t", "end") + lineEl(now, 34, now, 208, "st", 'stroke-dasharray="3 4"') + text(now, 222, "price now", "t", "middle");
      out += legend(200, 24, [["sa", "now"], ["so", "after the next expiry", true]]);
      return out + text(280, 242, "Left: lower prices. Right: higher prices. When options end, the hill gets lower", "tm", "middle");
    })()),
  },
  "usual-move": {
    title: "The expected range of one day",
    svg: svg(250, (() => {
      const mid = 118, one = 36;
      let out = rect(70, mid - 2 * one, 380, 4 * one, "fa", 'fill-opacity="0.07"') + rect(70, mid - one, 380, 2 * one, "fa", 'fill-opacity="0.13"');
      for (const [k, name] of [[2, "+ two usual moves"], [1, "+ one usual move"], [0, "opening price"], [-1, "− one usual move"], [-2, "− two usual moves"]] as const) out += lineEl(70, mid - k * one, 450, mid - k * one, "sa", `stroke-width="1.2"${k ? ' stroke-dasharray="5 4"' : ""}`) + text(456, mid - k * one + 4, name, k ? "tm" : "t", "start", 10);
      out += path(wave(70, 70, 450, (t) => mid - 62 * Math.sin(t * 3.4) + 20 * t + 6 * Math.sin(t * 23) * (t > 0 ? 1 : 0)), "st", 'stroke-width="2"');
      return out + text(70, 214, "00:00 UTC", "tm") + text(450, 214, "24:00", "tm", "end") + text(280, 240, "Hours outside the inner band, and still it closed inside", "tm", "middle");
    })()),
  },
  "day-quarters": {
    title: "The day in quarters, and where Bitcoin's low really falls",
    svg: svg(290, (() => {
      let out = text(20, 27, "day", "tm") + text(20, 53, "6 hours", "tm") + text(20, 79, "90 min", "tm") + rect(80, 14, 440, 20, "fa", 'fill-opacity="0.28" rx="3"');
      for (let q = 0; q < 4; q++) {
        out += rect(81 + q * 110, 40, 108, 20, "fa", `fill-opacity="${q % 2 ? 0.14 : 0.24}" rx="3"`) + text(135 + q * 110, 54, `Q${q + 1}`, "t", "middle");
        for (let s = 0; s < 4; s++) out += rect(81 + q * 110 + s * 27.5, 66, 26, 20, "fa", `fill-opacity="${s % 2 ? 0.1 : 0.18}" rx="2"`) + text(94 + q * 110 + s * 27.5, 80, String(s + 1), "tm", "middle", 10);
      }
      const real = [33.1, 11.0, 28.2, 27.6], toss = [29.5, 11.6, 26.3, 32.6];
      out += text(20, 118, "Days that make their low in this quarter, percent", "tm") + lineEl(80, 244, 520, 244, "sg");
      real.forEach((v, q) => { const x = 92 + q * 110, h = (p: number) => p * 3.1; out += rect(x, 244 - h(v), 40, h(v), "fa", 'rx="3"') + text(x + 20, 238 - h(v), v.toFixed(1), "t", "middle") + rect(x + 44, 244 - h(toss[q]!), 40, h(toss[q]!), "fn", 'fill-opacity="0.7" rx="3"') + text(x + 64, 238 - h(toss[q]!), toss[q]!.toFixed(1), "tm", "middle"); });
      return out + rect(150, 262, 10, 10, "fa", 'rx="2"') + text(166, 271, "Bitcoin, 1,459 days", "tm") + rect(310, 262, 10, 10, "fn", 'fill-opacity="0.7" rx="2"') + text(326, 271, "the same days as coin tosses", "tm");
    })()),
  },
  "inflation-stack": {
    title: "What adds up to 3.7 % inflation (United States, November 2026)",
    svg: svg(230, (() => {
      const parts: [string, number, string, string][] = [["Food", 0.46, "fn", "13.6 %"], ["Energy", 0.91, "fo", "7.1 %"], ["Goods", 0.13, "fn", "18.7 %"], ["Services", 2.17, "fa", "60.6 %"]], y = (v: number) => 180 - v * 40;
      let out = [0, 1, 2, 3, 4].map((v) => lineEl(60, y(v), 520, y(v), "sg", 'stroke-opacity="0.35"') + text(54, y(v) + 4, String(v), "tm", "end")).join(""), sum = 0;
      parts.forEach(([name, v, cls, weight], k) => {
        const x = 78 + k * 90;
        out += rect(x, y(sum + v), 60, v * 40, cls, 'fill-opacity="0.8" rx="2"') + text(x + 30, y(sum + v) - 7, `+${v.toFixed(2)}`, "t", "middle") + text(x + 30, 197, name, "t", "middle") + text(x + 30, 211, weight, "tm", "middle", 10);
        sum += v;
        out += lineEl(x + 60, y(sum), x + 90, y(sum), "sn", 'stroke-dasharray="2 3"');
      });
      return out + rect(438, y(3.68), 60, 3.68 * 40, "fn", 'fill-opacity="0.4" rx="2"') + text(468, y(3.68) - 7, "3.68", "t", "middle") + text(468, 197, "All prices", "t", "middle") + text(468, 211, "100 %", "tm", "middle", 10) + text(280, 227, "Under the names: the share of spending", "tm", "middle", 10);
    })()),
  },
  "yield-parts": {
    title: "A ten-year yield in two parts (United States)",
    svg: svg(230, (() => {
      const bar = (x: number, name: string, real: number, extra: number) => { const k = 30, base = 190, a = real * k, b = extra * k; return rect(x, base - a, 90, a, "fa", 'fill-opacity="0.8" rx="2"') + rect(x, base - a - b - 2, 90, b, "fo", 'fill-opacity="0.75" rx="2"') + text(x + 45, base - a / 2 + 4, real.toFixed(2), "t", "middle", 12) + text(x + 45, base - a - b / 2 + 2, extra.toFixed(2), "t", "middle", 12) + text(x + 45, base - a - b - 10, `${(real + extra).toFixed(2)} %`, "t", "middle", 13) + text(x + 45, 208, name, "tm", "middle"); };
      return lineEl(60, 190, 500, 190, "sg") + bar(90, "December 2025", 1.91, 2.24) + bar(250, "December 2026", 2.87, 2.17) + rect(376, 74, 10, 10, "fo", 'fill-opacity="0.75" rx="2"') + text(392, 83, "priced-in inflation", "t") + text(392, 98, "−0.07 in a year", "tm") + rect(376, 134, 10, 10, "fa", 'fill-opacity="0.8" rx="2"') + text(392, 143, "yield after inflation", "t") + text(392, 158, "+0.96 in a year", "tm");
    })()),
  },
  "rate-steps": {
    title: "What a longer bill says about later",
    svg: svg(230, (() => {
      const x = (m: number) => 70 + m * 62, y = (v: number) => 180 - (v - 4.2) * 190;
      let out = [4.2, 4.4, 4.6, 4.8, 5.0].map((v) => lineEl(70, y(v), 460, y(v), "sg", 'stroke-opacity="0.35"') + text(64, y(v) + 4, v.toFixed(1), "tm", "end")).join("");
      out += rect(x(0), y(4.46), x(3) - x(0) - 2, y(4.2) - y(4.46), "fa", 'fill-opacity="0.35"') + rect(x(3), y(4.86), x(6) - x(3), y(4.2) - y(4.86), "fo", 'fill-opacity="0.35"') + lineEl(x(0), y(4.46), x(3) - 2, y(4.46), "sa", 'stroke-width="2.4"') + lineEl(x(3), y(4.86), x(6), y(4.86), "so", 'stroke-width="2.4"') + lineEl(x(0), y(4.66), x(6), y(4.66), "st", 'stroke-width="1.6" stroke-dasharray="6 4"');
      out += text(x(1.5), y(4.46) + 18, "3-month bill: 4.46", "t", "middle") + text(x(4.5), y(4.86) - 8, "these three months: 4.86", "t", "middle") + text(x(6) + 6, y(4.66) + 4, "6-month bill:", "t") + text(x(6) + 6, y(4.66) + 18, "4.66", "t");
      for (const m of [0, 3, 6]) out += text(x(m), 198, m ? `${m} months` : "today", "tm", "middle");
      return out + text(280, 222, "The dashed line is the average of both blocks: (4.46 + 4.86) ÷ 2 = 4.66", "tm", "middle");
    })()),
  },
  "season-band": {
    title: "Gas in storage: this year against the season",
    svg: svg(240, (() => {
      const mean = (t: number) => 118 + 58 * Math.cos(t * 6.283 - 1.4), wide = (t: number) => 20 + 8 * Math.sin(t * 9), top = wave(60, 50, 500, (t) => mean(t) - wide(t)), low = wave(60, 50, 500, (t) => mean(t) + wide(t));
      let out = `<path d="M${top.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} L${[...low].reverse().map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} z" class="fn" fill-opacity="0.22"/>`;
      out += path(wave(60, 50, 500, mean), "sn", 'stroke-width="1.4" stroke-dasharray="5 4"') + path(wave(60, 50, 488, (t) => mean(t * 0.973) + 14 - 62 * t), "so", 'stroke-width="2.4"');
      const end = mean(0.973) + 14 - 62;
      out += `<circle cx="488" cy="${end.toFixed(1)}" r="4.5" class="fo"/>` + text(498, end + 1, "above", "t") + text(498, end + 14, "the band", "t") + text(50, 212, "January", "tm") + text(500, 212, "December", "tm", "end");
      return out + text(280, 232, "The band: lowest to highest of the five years before", "tm", "middle") + legend(50, 24, [["so", "this year"], ["sn", "average", true]]);
    })()),
  },
  "home-prices": {
    title: "Who makes the price while the exchange is open, and while it is closed",
    svg: svg(250, (() => {
      const box = (x: number, y: number, w: number, head: string, small: string, cls = "sn") => rect(x, y, w, 44, "fs", 'rx="6"') + rect(x, y, w, 44, cls, 'rx="6" stroke-width="1.4"') + text(x + w / 2, y + 19, head, "t", "middle") + text(x + w / 2, y + 34, small, "tm", "middle", 10);
      const arrow = (x1: number, y: number, x2: number, cls: string) => { const d = x2 > x1 ? 1 : -1; return lineEl(x1, y, x2 - d * 6, y, cls, 'stroke-width="2"') + `<path d="M${x2 - d * 8},${y - 4} L${x2},${y} L${x2 - d * 8},${y + 4}" class="${cls}" fill="none" stroke-width="2"/>`; };
      let out = text(20, 24, "Exchange open", "t") + box(20, 36, 140, "Stock exchange", "thousands of traders") + box(210, 36, 130, "Index price", "every second", "sa") + box(400, 36, 140, "The contract", "follows", "so") + arrow(160, 58, 210, "sa") + arrow(340, 58, 400, "sa");
      out += lineEl(20, 112, 540, 112, "sg", 'stroke-dasharray="3 4"') + text(20, 140, "Exchange closed", "t") + rect(20, 152, 140, 44, "sn", 'rx="6" stroke-dasharray="4 4"') + text(90, 171, "Stock exchange", "tm", "middle") + text(90, 186, "no price", "tm", "middle", 10);
      out += box(210, 152, 130, "Index price", "an average of it", "sa") + box(400, 152, 140, "The contract", "its own few traders", "so") + arrow(400, 166, 340, "so") + arrow(340, 184, 400, "sa");
      return out + text(280, 232, "At night the contract is measured against itself: nothing outside can correct it", "tm", "middle");
    })()),
  },
  "night-session": {
    title: "One day in two parts: the night and the session",
    svg: svg(250, (() => {
      const y = (v: number) => 190 - (v - 98) * 20, X = [50, 150, 330, 430, 520] as const;
      let out = rect(X[1], 30, X[2] - X[1], 170, "fa", 'fill-opacity="0.1"') + text(100, 24, "session", "tm", "middle") + text(240, 24, "night: exchange closed", "t", "middle") + text(425, 24, "next session", "tm", "middle");
      const a: [number, number][] = [[50, 100], [66, 100.8], [82, 100.4], [98, 101.4], [116, 101], [132, 101.9], [150, 101.5]], b: [number, number][] = [[150, 101.5], [180, 101.8], [212, 101.2], [246, 102.2], [282, 103.2], [306, 103], [330, 104]], c: [number, number][] = [[330, 104], [350, 104.5], [370, 103.7], [394, 103.1], [416, 103.6], [446, 102.6], [480, 103], [520, 102.4]];
      for (const [part, cls] of [[a, "sn"], [b, "sa"], [c, "so"]] as const) out += path(part.map(([x, v]) => [x, y(v)] as [number, number]), cls, 'stroke-width="2.4"');
      for (const [x, v, name, dy] of [[150, 101.5, "close 101.50", 24], [330, 104, "opening 104.00", -12], [520, 102.4, "close 102.40", 24]] as const) out += `<circle cx="${x}" cy="${y(v)}" r="4" class="fn"/>` + text(x, y(v) + dy, name, "t", x > 500 ? "end" : "middle");
      return out + text(240, 220, "night: +2.46 %", "t", "middle") + text(430, 220, "session: −1.54 %", "t", "middle") + text(280, 242, "From close to close it was only +0.89 %", "tm", "middle");
    })()),
  },
  "four-corners": {
    title: "Strength against its change: the usual way round",
    svg: svg(302, (() => {
      const cx = 280, cy = 140, way: [number, number][] = Array.from({ length: 34 }, (_, i) => { const u = Math.PI * (1.28 - i * 0.0475); return [cx + 118 * Math.cos(u) * (1 + i * 0.004), cy - 74 * Math.sin(u) * (1 + i * 0.004)]; });
      let out = rect(cx, 24, 220, 116, "fu", 'fill-opacity="0.07"') + rect(60, 140, 220, 116, "fd", 'fill-opacity="0.07"') + lineEl(60, cy, 500, cy, "sn") + lineEl(cx, 24, cx, 256, "sn");
      out += text(490, 42, "Strong, gaining", "t", "end") + text(490, 248, "Strong, losing pace", "t", "end") + text(70, 248, "Weak, falling behind", "t") + text(70, 42, "Weak, catching up", "t") + path(way, "sa", 'stroke-width="2.4"');
      way.forEach(([x, y], i) => { if (i % 8 === 0 && i < 33) out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" class="fa"/>`; });
      const [ex, ey] = way[33]!;
      out += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="6" class="fa"/>` + text(ex + 12, ey + 4, "now", "t") + text(way[0]![0] - 8, way[0]![1] + 16, "20 days ago", "tm", "end", 10);
      return out + text(500, 270, "ahead of the average →", "tm", "end", 10) + text(cx, 14, "↑ the lead grows", "tm", "middle", 10) + text(280, 292, "A market that turns goes up first, then to the right", "tm", "middle");
    })()),
  },
  "daily-multiple": {
    title: "Ten days, five up and five down by 5 %: the price ends almost where it began",
    svg: svg(250, (() => {
      const r = [0.05, -0.05, 0.05, -0.05, -0.05, 0.05, -0.05, 0.05, 0.05, -0.05], y = (v: number) => 120 - (v - 100) * 4.1, line = (l: number): [number, number][] => { let v = 100; const out: [number, number][] = [[60, y(100)]]; r.forEach((x, i) => { v *= 1 + l * x; out.push([60 + (i + 1) * 38, y(v)]); }); return out; };
      let out = [90, 100, 110].map((v) => lineEl(60, y(v), 440, y(v), "sg", 'stroke-opacity="0.4"') + text(54, y(v) + 4, String(v), "tm", "end")).join("");
      for (const [l, cls, name] of [[1, "sn", "itself 98.8"], [2, "sa", "2 times 95.1"], [3, "so", "3 times 89.2"]] as const) { const p = line(l); out += path(p, cls, 'stroke-width="2.4"') + text(448, p[10]![1] + 4, name, "t"); }
      return out + text(60, 204, "day 0", "tm") + text(440, 204, "day 10", "tm", "end") + text(280, 236, "Each fund did exactly what it promised, every single day", "tm", "middle");
    })()),
  },
  "who-holds-then": {
    title: "A payment goes to whoever holds the position at that second",
    svg: svg(210, (() => {
      const x = (h: number) => 40 + h * 16.5;
      let out = lineEl(40, 150, 436, 150, "sg") + [0, 8, 16, 24].map((h) => lineEl(x(h), 40, x(h), 156, "sa", 'stroke-width="1.4" stroke-dasharray="4 4"') + text(x(h), 172, `${String(h % 24).padStart(2, "0")}:00`, "tm", "middle")).join("");
      const bar = (a: number, b: number, y: number, name: string, paid: string, cls: string) => rect(x(a), y, x(b) - x(a), 20, cls, 'fill-opacity="0.6" rx="4"') + text(x(a) + 8, y + 14, name, "t") + text(446, y + 14, paid, "t");
      out += bar(1, 7, 48, "6 hours", "0 payments", "fn") + bar(7.8, 8.4, 80, "", "1 payment", "fo") + text(x(8.4) + 8, 94, "36 minutes", "t") + bar(2, 22, 112, "20 hours", "2 payments", "fa");
      return out + text(280, 200, "Not the length of the trade counts, but how many payment times it covers", "tm", "middle");
    })()),
  },
  "event-cases": {
    title: "What counts as a case: held for 3 candles",
    svg: svg(266, (() => {
      const O = [100, 99, 98, 97, 99, 100, 101, 100, 98, 99, 97, 98], x = (k: number) => 46 + (k - 1) * 45, y = (v: number) => 160 - (v - 96.6) * 24;
      const held = (from: number, to: number, name: string, cls: string) => rect(x(from) - 21, 30, (to - from) * 45, 142, cls, 'fill-opacity="0.1"') + text((x(from) + x(to)) / 2 - 21, 24, name, "t", "middle");
      let out = held(3, 6, "case 1: +2.04 %", "fu") + held(8, 11, "case 2: −3.00 %", "fd");
      for (let k = 1; k <= 11; k++) { const o = O[k - 1]!, c = O[k]!; out += candle(x(k), y(o), y(Math.max(o, c) + 0.4), y(Math.min(o, c) - 0.4), y(c), 20) + text(x(k), 196, String(k), "tm", "middle"); }
      for (const [k, counts] of [[2, true], [3, false], [7, true]] as const) out += `<circle cx="${x(k)}" cy="212" r="5.5" class="${counts ? "fa" : "sn"}"${counts ? "" : ' stroke-width="1.8"'}/>`;
      return out + `<circle cx="60" cy="238" r="5.5" class="fa"/>` + text(72, 242, "true at the close: counts", "t") + `<circle cx="280" cy="238" r="5.5" class="sn" stroke-width="1.8"/>` + text(292, 242, "true, but a case is still running", "t") + text(280, 260, "In at the opening of the next candle, out three openings later", "tm", "middle", 10);
    })()),
  },
  "event-slide": {
    title: "The same pattern of cases, slid along the same moves",
    svg: svg(250, (() => {
      const m = [0.4, -0.2, 0.9, 0.1, -0.5, 0.8, -0.1, 0.3, -0.7, 0.6, -0.3, -0.1], x = (k: number) => 104 + k * 30, zero = 76;
      let out = lineEl(90, zero, 450, zero, "sg") + text(10, zero + 4, "Move", "t") + text(456, 24, "Average", "tm");
      m.forEach((v, k) => { out += rect(x(k) - 10, v > 0 ? zero - v * 55 : zero, 20, Math.abs(v) * 55, v > 0 ? "fu" : "fd", 'rx="2" fill-opacity="0.75"') + text(x(k), 128, String(k + 1), "tm", "middle", 10); });
      ([["As it was", [2, 5, 9], "+0.77 %", "fa"], ["Slid by 3", [5, 8, 0], "+0.17 %", "fn"], ["Slid by 11", [1, 4, 8], "−0.47 %", "fn"]] as const).forEach(([name, at, avg, cls], r) => {
        const y = 154 + r * 28;
        out += text(10, y + 4, name, "t") + lineEl(90, y, 450, y, "sg", 'stroke-opacity="0.5"') + at.map((k) => `<circle cx="${x(k)}" cy="${y}" r="6" class="${cls}"/>`).join("") + text(456, y + 4, avg, "t");
      });
      return out + text(280, 242, "What leaves the right end comes back in on the left", "tm", "middle", 10);
    })()),
  },
  "scan-best": {
    title: "The best of many useless ideas",
    svg: svg(232, (() => {
      const x = (z: number) => 130 + z * 82;
      let out = [0, 1, 2, 3, 4, 5].map((z) => lineEl(x(z), 34, x(z), 184, "sg", 'stroke-opacity="0.45"') + text(x(z), 200, String(z), "tm", "middle")).join("");
      out += lineEl(x(1.96), 28, x(1.96), 184, "so", 'stroke-dasharray="4 4" stroke-width="1.5"') + text(x(1.96), 20, "enough for a single idea: 1.96", "t", "middle");
      ([["1 idea", 0.06, 0.67, 1.96], ["best of 10", 1.13, 1.83, 2.8], ["best of 100", 2.18, 2.7, 3.47], ["best of 1,000", 2.97, 3.39, 4.05]] as const).forEach(([name, low, mid, high], r) => {
        const y = 54 + r * 36;
        out += text(120, y + 4, name, "t", "end") + lineEl(x(low), y, x(high), y, "sa", 'stroke-width="6" stroke-linecap="round" stroke-opacity="0.45"') + `<circle cx="${x(mid)}" cy="${y}" r="5.5" class="fa"/>` + text(x(high) + 12, y + 4, mid.toFixed(1), "t");
      });
      return out + text(x(2.5), 222, "strength |z| of the best one; the number is the middle case", "tm", "middle", 10);
    })()),
  },
  "journey-tests": {
    title: "New high of 200 candles, held for 12 hours",
    svg: svg(262, (() => {
      const x = (v: number) => 250 + (v + 0.4) * 190;
      let out = [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => lineEl(x(v), 26, x(v), 212, "sg", `stroke-opacity="${v === 0 ? 1 : 0.4}"`) + text(x(v), 228, `${v > 0 ? "+" : v < 0 ? "\u2212" : ""}${Math.abs(v).toFixed(1)} %`, "tm", "middle", 10)).join("");
      out += lineEl(x(0.12), 26, x(0.12), 212, "so", 'stroke-dasharray="4 4" stroke-width="1.5"') + text(x(0.12) + 5, 20, "costs, about 0.12 %", "t", "start", 10);
      ([["2023/24: found here", 0.524, 0.209, "sn", "fn"], ["2024/25", 0.199, 0.24, "sa", "fa"], ["2025/26", 0.29, 0.234, "sa", "fa"], ["Exam A: twenty fresh coins", 0.226, 0.153, "sa", "fa"], ["Exam B: three earlier years", 0.387, 0.161, "sa", "fa"]] as const).forEach(([name, v, e, line, dot], r) => {
        const y = 46 + r * 36;
        out += text(166, y + 4, name, "t", "end") + lineEl(x(v - 1.96 * e), y, x(v + 1.96 * e), y, line, 'stroke-width="5" stroke-linecap="round" stroke-opacity="0.45"') + `<circle cx="${x(v).toFixed(1)}" cy="${y}" r="5" class="${dot}"/>` + text(x(v + 1.96 * e) + 10, y + 4, `+${v.toFixed(2)}`, "t", "start");
      });
      return out + text(x(0.3), 250, "difference from any other moment, per case", "tm", "middle", 10);
    })()),
  },
  "season-halves": {
    title: "Bitcoin, 24 hours of the day: does the first half say anything about the second?",
    svg: svg(284, (() => {
      const size = [[0.36, 0.29], [0.39, 0.32], [0.34, 0.32], [0.29, 0.27], [0.26, 0.24], [0.26, 0.26], [0.29, 0.25], [0.31, 0.25], [0.3, 0.3], [0.28, 0.27], [0.28, 0.23], [0.28, 0.23], [0.31, 0.3], [0.47, 0.39], [0.6, 0.5], [0.53, 0.48], [0.42, 0.32], [0.44, 0.35], [0.41, 0.3], [0.41, 0.27], [0.38, 0.27], [0.35, 0.28], [0.36, 0.3], [0.3, 0.26]] as const;
      const way = [[-0.003, -0.008], [-0.022, -0.015], [0.021, -0.004], [0.009, 0.011], [0.003, 0.006], [0.017, -0.02], [0.016, -0.008], [-0.008, -0.001], [0.033, 0.027], [0.033, -0.019], [0.003, -0.012], [0.015, 0.023], [0.001, -0.015], [-0.027, -0.01], [0.015, -0.021], [0.015, 0], [-0.009, -0.013], [0.062, -0.01], [0.002, -0.034], [-0.033, 0.003], [-0.004, 0.023], [0.038, 0.029], [0.04, -0.001], [-0.013, -0.039]] as const;
      const panel = (left: number, name: string, dots: readonly (readonly [number, number])[], low: number, high: number, ticks: number[], digits: number, like: string, named: Record<number, [string, number, number]>) => {
        const x = (v: number) => left + (v - low) / (high - low) * 200, y = (v: number) => 236 - (v - low) / (high - low) * 190;
        let out = text(left + 100, 18, name, "t", "middle", 12) + text(left + 100, 34, like, "tm", "middle") + rect(left, 46, 200, 190, "fn", 'fill-opacity="0.05"');
        for (const t of ticks) out += lineEl(x(t), 46, x(t), 236, "sg", 'stroke-opacity="0.35"') + lineEl(left, y(t), left + 200, y(t), "sg", 'stroke-opacity="0.35"') + text(x(t), 250, t.toFixed(digits), "tm", "middle", 9) + text(left - 5, y(t) + 3, t.toFixed(digits), "tm", "end", 9);
        out += lineEl(x(low), y(low), x(high), y(high), "sn", 'stroke-dasharray="4 4"');
        dots.forEach(([a, b], h) => { out += `<circle cx="${x(a).toFixed(1)}" cy="${y(b).toFixed(1)}" r="4" class="fa" fill-opacity="0.85"/>`; const n = named[h]; if (n) out += text(x(a) + n[1], y(b) + n[2], n[0], "t", n[1] < 0 ? "end" : "start", 10); });
        return out;
      };
      return panel(52, "Size of the move", size, 0.2, 0.65, [0.2, 0.35, 0.5, 0.65], 2, "alike: 0.91", { 14: ["14:00", 6, -7], 15: ["15:00", -8, 3], 13: ["13:00", -8, 3] }) + panel(334, "Direction", way, -0.05, 0.07, [-0.04, 0, 0.04], 2, "alike: 0.23", { 17: ["17:00", -8, 14], 21: ["21:00", 8, 2], 23: ["23:00", 8, 4] }) + text(280, 274, "across: Dec 2023 to June 2025, upwards: June 2025 to Dec 2026, percent per hour", "tm", "middle", 10);
    })()),
  },
  "lead-quiet": {
    title: "The same value, traded often and seldom",
    svg: svg(250, (() => {
      const v = [0, 0, 1, 1, 2, 4, 4, 3, 3, 3, 5, 6, 6, 6, 7, 7], X = (k: number) => 48 + k * 30, y = (p: number, base: number) => base - p * 9, trades = [0, 3, 7, 11, 14];
      const steps = (f: (k: number) => number, base: number): [number, number][] => v.flatMap((_, k) => [[X(k), y(f(k), base)], [X(k + 1), y(f(k), base)]] as [number, number][]);
      const last = (k: number) => v[[...trades].reverse().find((t) => t <= k)!]!;
      let out = text(48, 18, "Busy market: a trade in every minute", "t") + path(steps((k) => v[k]!, 96), "sa", 'stroke-width="2.2"') + text(48, 126, "Quiet market: only five trades", "t") + path(steps((k) => v[k]!, 208), "sn", 'stroke-width="1.5" stroke-dasharray="4 3"') + path(steps(last, 208), "so", 'stroke-width="2.4"');
      out += trades.map((k) => `<circle cx="${X(k)}" cy="${y(v[k]!, 208)}" r="4.5" class="fo"/>`).join("") + lineEl(X(5), 36, X(5), 212, "sg", 'stroke-dasharray="3 4"') + lineEl(X(7), 36, X(7), 212, "sg", 'stroke-dasharray="3 4"');
      return out + text(X(5) + 4, 32, "jump", "tm", "start", 10) + text(X(7) + 4, 32, "first seen here", "tm", "start", 10) + legend(48, 238, [["so", "last trade"], ["sn", "true value", true]]) + text(530, 238, "time →", "tm", "end", 10);
    })()),
  },
  "like-fan": {
    title: "Twenty similar times: one of them is always spectacular",
    svg: svg(246, (() => {
      const next = noise(11), x = (k: number) => 40 + k * 7, y = (p: number) => 122 - p * 22, now: [number, number][] = [];
      let p = -2.4; const past: number[] = []; for (let k = 0; k <= 40; k++) { past.push(p); p += (next() - 0.44) * 0.62; }
      const end = past[40]!; past.forEach((q, k) => now.push([x(k), y(q - end)]));
      const lines = Array.from({ length: 20 }, () => { let q = 0; return Array.from({ length: 25 }, (_, k): [number, number] => { if (k) q += (next() - 0.5) * 1.15; return [x(40 + k), q]; }); }).sort((a, b) => a[24]![1] - b[24]![1]);
      const mean = Array.from({ length: 25 }, (_, k): [number, number] => [x(40 + k), y(lines.reduce((s, l) => s + l[k]![1], 0) / 20)]), draw = (l: [number, number][]) => l.map(([a, q]) => [a, y(q)] as [number, number]);
      let out = lineEl(40, y(0), 488, y(0), "sg") + lineEl(x(40), 24, x(40), 214, "sn", 'stroke-dasharray="4 4"') + text(x(40), 18, "now", "t", "middle");
      out += lines.map((l, i) => path(draw(l), i === 19 ? "su" : "sn", i === 19 ? 'stroke-width="2.4"' : 'stroke-width="1.1" stroke-opacity="0.6"')).join("") + path(mean, "sa", 'stroke-width="2.6"') + path(now, "st", 'stroke-width="2.4"');
      return out + text(494, y(lines[19]![24]![1]) + 4, "the post", "t", "start", 10) + text(494, mean[24]![1] + 4, "average", "t", "start", 10) + text(280, 238, "drawn with random numbers", "tm", "middle", 10);
    })()),
  },
  "other-same": {
    title: "Most of the answer comes in the same candle",
    svg: svg(210, (() => {
      const base = 158, y = (v: number) => base - v * 128, bar = (x: number, v: number, cls: string) => rect(x, Math.min(y(v), base), 90, Math.max(2, Math.abs(y(v) - base)), cls, 'rx="3"');
      return lineEl(40, base, 520, base, "sg") + bar(110, 0.88, "fo") + bar(350, -0.014, "fo") + text(155, y(0.88) - 8, "0.88", "t", "middle", 13) + text(395, base - 10, "−0.014", "t", "middle", 13)
        + text(155, 178, "same minute", "t", "middle") + text(395, 178, "one minute later", "t", "middle") + text(280, 202, "Bitcoin and Ether, how alike their changes are (measured in “Who moves first?”)", "tm", "middle", 10);
    })()),
  },
  "cot-delay": {
    title: "What a test may know, and when",
    svg: svg(196, (() => {
      const x = (d: number) => 60 + d * 68, days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      let out = rect(x(1), 66, x(4) - x(1), 36, "fo", 'opacity="0.18"') + lineEl(40, 102, 530, 102, "sg");
      out += days.map((d, k) => lineEl(x(k), 97, x(k), 107, "sg") + text(x(k), 122, d, "tm", "middle")).join("");
      out += `<circle cx="${x(1)}" cy="102" r="5" class="fa"/><circle cx="${x(4)}" cy="102" r="5" class="fo"/>` + lineEl(x(1), 56, x(1), 97, "sa", 'stroke-width="1.5"') + lineEl(x(4), 40, x(4), 97, "so", 'stroke-width="1.5"');
      out += text(x(1), 50, "positions counted", "t", "middle") + text(x(4), 34, "published 15:30 New York", "t", "middle") + text((x(1) + x(4)) / 2, 89, "nobody outside knows", "tm", "middle", 10);
      return out + text(280, 156, "In the autumn of 2025: counted 30 September, published 19 November.", "t", "middle") + text(280, 180, "A test uses each report only from the day it appeared.", "tm", "middle", 10);
    })()),
  },
  "spot-two": {
    title: "Two prices for one coin",
    svg: svg(226, (() => {
      const next = noise(31), x = (k: number) => 40 + k * 8, spot: [number, number][] = [], contract: [number, number][] = [];
      let p = 0, g = 0; const gaps: number[] = [];
      for (let k = 0; k <= 60; k++) { p += (next() - 0.48) * 0.9; g = 0.86 * g + (next() - 0.47) * 0.9; const y = 120 - p * 9; spot.push([x(k), y]); contract.push([x(k), y - g * 13]); gaps.push(g); }
      const at = gaps.indexOf(Math.max(...gaps));
      let out = path(spot, "sa", 'stroke-width="2.2"') + path(contract, "so", 'stroke-width="2.2"') + lineEl(x(at), contract[at]![1], x(at), spot[at]![1], "st", 'stroke-width="1.5" stroke-dasharray="3 3"');
      out += text(x(at), contract[at]![1] - 8, "the gap: longs pay funding", "t", "middle");
      return out + legend(48, 206, [["sa", "coin (spot)"], ["so", "perpetual contract"]]) + text(530, 206, "drawn with random numbers", "tm", "end", 10);
    })()),
  },
  "liq-parts": {
    title: "What the Fed took away, the reverse repo gave back",
    svg: svg(232, (() => {
      const base = 188, h = (v: number) => v * 0.018, column = (x: number, soma: number, tga: number, rrp: number, label: string) => {
        const top = base - h(soma), net = soma - tga - rrp;
        return rect(x, base - h(net), 92, h(net), "fa", 'rx="2"') + rect(x, base - h(net + tga), 92, h(tga), "fo", 'rx="1"') + rect(x, top, 92, Math.max(1, h(rrp)), "fn", 'rx="1"')
          + text(x + 46, top - 8, `Fed ${soma.toLocaleString("en-US")}`, "t", "middle") + text(x + 46, base - h(net) / 2, `net ${net.toLocaleString("en-US")}`, "t", "middle") + text(x + 46, base + 16, label, "tm", "middle");
      };
      return lineEl(40, base, 520, base, "sg") + column(110, 8054, 435, 2216, "end of 2022") + column(330, 6369, 906, 1, "end of 2026")
        + legend(70, 224, [["fa", "net"], ["fo", "Treasury cash"], ["fn", "reverse repo"]]) + text(520, 224, "billions of dollars", "tm", "end", 10);
    })()),
  },
  "levels-trap": {
    title: "Unrelated, and they look alike",
    svg: svg(214, (() => {
      const a = noise(7), b = noise(19), x = (k: number) => 40 + k * 4, one: [number, number][] = [], two: [number, number][] = [];
      let p = 0, q = 0;
      for (let k = 0; k <= 120; k++) { p += (a() - 0.4) * 1.2; q += (b() - 0.41) * 1.2; one.push([x(k), 168 - p * 4.4]); two.push([x(k), 180 - q * 4.6]); }
      return path(one, "sa", 'stroke-width="2.2"') + path(two, "so", 'stroke-width="2.2"') + legend(48, 204, [["sa", "one series"], ["so", "another, independent"]]) + text(530, 204, "drawn with random numbers", "tm", "end", 10);
    })()),
  },
  "mood-follows": {
    title: "An index made from the price turns after it",
    svg: svg(220, (() => {
      const next = noise(41), x = (k: number) => 40 + k * 8, price: number[] = [0];
      for (let k = 1; k <= 60; k++) price.push(price[k - 1]! + Math.sin(k / 7) * 0.7 + (next() - 0.5) * 0.6);
      const mood = price.map((v, k) => (v - price.slice(Math.max(0, k - 9), k + 1).reduce((s, w) => s + w, 0) / Math.min(k + 1, 10)));
      const low = Math.min(...price), high = Math.max(...price), far = Math.max(...mood.map(Math.abs)) || 1;
      return path(price.map((v, k) => [x(k), 100 - ((v - low) / (high - low)) * 72] as [number, number]), "sa", 'stroke-width="2.2"')
        + lineEl(40, 152, 520, 152, "sg", 'stroke-dasharray="3 4"') + path(mood.map((v, k) => [x(k), 152 - (v / far) * 30] as [number, number]), "so", 'stroke-width="2.2"')
        + legend(48, 210, [["sa", "price"], ["so", "mood built from it"]]) + text(530, 210, "drawn with random numbers", "tm", "end", 10);
    })()),
  },
  "locked-after": {
    title: "The ten strongest ideas, before and after the lock",
    svg: svg(312, (() => {
      // scripts/forward_study.py, daily candles of ten coins, held 5 days: advantage in the locked direction, in percent.
      const rows: [string, number, number][] = [["Giant candle up", 4.08, 3.9], ["RSI rises above 70", 2.78, 0.87], ["New high of 200 candles", 3.85, -0.95], ["MACD crosses down (sell)", 1.9, -1.16], ["Saturday begins (sell)", 0.45, 0.26],
        ["Hardly any volume (sell)", 2.62, 0.38], ["New high of 55 candles", 2.16, 1.06], ["Swings explode", 3.21, 1.06], ["4 closes down (sell)", 1.59, 0.75], ["Outside candle", 0.65, -0.47]];
      const zero = 250, x = (v: number) => zero + v * 56, top = 26;
      let out = text(zero, 16, "0 %", "tm", "middle", 10) + lineEl(zero, 22, zero, 276, "sn");
      for (const g of [2, 4]) out += lineEl(x(g), 22, x(g), 276, "sg", 'stroke-dasharray="3 4"') + text(x(g), 16, `+${g} %`, "tm", "middle", 10);
      rows.forEach(([name, then, later], k) => {
        const y = top + k * 25;
        out += text(168, y + 12, name, "t", "end", 10.5) + rect(zero, y, x(then) - zero, 9, "fn", 'fill-opacity="0.55"') + rect(Math.min(zero, x(later)), y + 10, Math.abs(x(later) - zero), 9, later >= 0 ? "fa" : "fd");
      });
      return out + rect(176, 289, 10, 9, "fn", 'fill-opacity="0.55"') + text(192, 297, "up to 2025", "tm", "start", 10) + rect(268, 289, 10, 9, "fa") + text(284, 297, "2026, locked", "tm", "start", 10) + rect(366, 289, 10, 9, "fd") + text(382, 297, "2026, turned round", "tm", "start", 10);
    })()),
  },
  "pair-gap": {
    title: "The distance of a pair, before and after it was chosen",
    svg: svg(248, (() => {
      const next = noise(23), x = (k: number) => 40 + k * 3, y = (g: number) => 126 - g * 24, cut = 96, first: number[] = [];
      let g = 0; for (let k = 0; k <= cut; k++) { first.push(g); g = 0.8 * g + (next() - 0.5) * 2.5; }
      const middle = first.reduce((a, v) => a + v, 0) / first.length, gaps = first.map((v) => v - middle);       // fitted: the first part swings around zero
      g = gaps[cut]!; for (let k = cut + 1; k <= 160; k++) { g += (next() - 0.43) * 0.75; gaps.push(g); }
      const line = gaps.map((v, k): [number, number] => [x(k), y(v)]);
      let out = rect(40, 26, x(cut) - 40, 180, "fa", 'fill-opacity="0.07"') + text((40 + x(cut)) / 2, 20, "chosen here: the weights are fitted", "t", "middle") + text((x(cut) + 520) / 2, 20, "unseen", "t", "middle");
      for (const l of [2, 0, -2]) out += lineEl(40, y(l), 520, y(l), l ? "so" : "sg", l ? 'stroke-dasharray="5 4" stroke-opacity="0.8"' : "") + text(526, y(l) + 4, l ? `${l > 0 ? "+" : "−"}2` : "0", "tm");
      return out + lineEl(x(cut), 26, x(cut), 206, "sn", 'stroke-dasharray="4 4"') + path(line, "sa", 'stroke-width="2"') + text(280, 226, "distance in deviations", "tm", "middle", 10) + text(280, 241, "drawn with random numbers", "tm", "middle", 10);
    })()),
  },
};

/** Fixed colours for figures exported to the vault (readable on light and dark themes). */
export const FIGURE_STYLE = `<style>
text{font-family:ui-monospace,Consolas,monospace}
.t{fill:#9aa0a8}.tm{fill:#7c8089}
.fu{fill:#0ecb81}.fd{fill:#f6465d}.fa{fill:#9b7cf6}.fo{fill:#f7931a}.fn{fill:#8a8d94}.fs{fill:#2a2d35}
.su{stroke:#0ecb81;fill:none}.sd{stroke:#f6465d;fill:none}.sa{stroke:#9b7cf6;fill:none}.so{stroke:#f7931a;fill:none}
.sn{stroke:#8a8d94;fill:none}.sg{stroke:#5a5e66;fill:none}.st{stroke:#9aa0a8;fill:none}
</style>`;

export function exportFigure(name: string): string {
  const f = FIGURES[name];
  if (!f) throw new Error(`unknown figure ${name}`);
  return f.svg.replace(/(<svg[^>]*>)/, `$1${FIGURE_STYLE}`) + "\n";
}
