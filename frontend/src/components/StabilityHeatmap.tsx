import type { Metrics } from "../api";
import { palette, rgba } from "../theme";

interface Row {
  params: Record<string, number>;
  in_sample: Metrics;
  out_of_sample: Metrics;
}

/** The settings that actually differ between rows. */
export function variedKeys(rows: Row[]): string[] {
  if (rows.length === 0) return [];
  return Object.keys(rows[0]!.params).filter((k) => new Set(rows.map((r) => r.params[k])).size > 1);
}

/** Cell colour: green for profit, red for loss, stronger the further from zero. */
export function heatColor(value: number, maxAbs: number): string {
  if (maxAbs <= 0 || value === 0) return rgba(palette.neutral, 0.18);
  const a = Math.min(1, Math.abs(value) / maxAbs) * 0.75 + 0.1;
  return rgba(value > 0 ? palette.up : palette.down, Number(a.toFixed(2)));
}

/**
 * Out-of-sample net P&L for every pair of two varied settings. A robust choice sits in a
 * region of similar colour; a lone bright cell surrounded by red is usually luck.
 */
export function StabilityHeatmap({ rows, money }: { rows: Row[]; money: (v: number) => string }) {
  const keys = variedKeys(rows);
  if (keys.length !== 2) {
    return (
      <p id="opt-heatmap-note" className="muted small">
        Stability map: vary exactly two settings (with several values each) to see a map of nearby settings.
        {keys.length > 2 ? ` Currently ${keys.length} settings vary.` : ""}
      </p>
    );
  }
  const [xKey, yKey] = keys as [string, string];
  const xs = [...new Set(rows.map((r) => r.params[xKey]!))].sort((a, b) => a - b);
  const ys = [...new Set(rows.map((r) => r.params[yKey]!))].sort((a, b) => b - a);
  const cell = new Map(rows.map((r) => [`${r.params[xKey]}|${r.params[yKey]}`, r]));
  const maxAbs = Math.max(0, ...rows.map((r) => Math.abs(r.out_of_sample.net_pnl)));
  const chosen = rows[0]!; // rows arrive sorted by the in-sample ranking
  return (
    <div className="heatmap-wrap">
      <h4>Stability map: out-of-sample net P&amp;L</h4>
      <p className="muted small">
        Each square is one combination. Look for a broad area of green, not a single bright square: settings
        whose neighbours also hold up are less likely to be luck. The outlined square is the in-sample favourite.
      </p>
      <table id="opt-heatmap" className="heatmap">
        <thead>
          <tr>
            <th>{yKey} ↓ / {xKey} →</th>
            {xs.map((x) => <th key={x}>{x}</th>)}
          </tr>
        </thead>
        <tbody>
          {ys.map((y) => (
            <tr key={y}>
              <th>{y}</th>
              {xs.map((x) => {
                const r = cell.get(`${x}|${y}`);
                if (!r) return <td key={x} className="muted">-</td>;
                const isChosen = r === chosen;
                return (
                  <td key={x} style={{ background: heatColor(r.out_of_sample.net_pnl, maxAbs) }}
                    className={isChosen ? "chosen" : ""}
                    title={`in-sample ${money(r.in_sample.net_pnl)}, out-of-sample ${money(r.out_of_sample.net_pnl)}`}>
                    {money(r.out_of_sample.net_pnl)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
