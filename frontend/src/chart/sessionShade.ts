// Solid bands behind the candles for non-RTH bars (D-026).
import type {
  IChartApi,
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  Time,
} from "lightweight-charts";
import { palette, rgba } from "../theme";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];

/** Overnight shading: a faint tint of the accent colour, read when drawing so theme changes apply. */
export function ethShade(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--eth-shade").trim() || rgba(palette.accent, 0.035);
}

/** Runs of consecutive overnight or closed bars as [firstIndex, lastIndex]. 24/7 markets are never shaded. */
export function sessionRuns(bars: readonly { session: string }[]): [number, number][] {
  const runs: [number, number][] = [];
  let start: number | null = null;
  bars.forEach((bar, i) => {
    const shaded = bar.session === "eth" || bar.session === "closed";
    if (shaded && start === null) start = i;
    if (!shaded && start !== null) {
      runs.push([start, i - 1]);
      start = null;
    }
  });
  if (start !== null) runs.push([start, bars.length - 1]);
  return runs;
}

export class SessionShade implements ISeriesPrimitive<Time> {
  private runs: [number, number][] = [];
  private chart: IChartApi | null = null;
  private requestUpdate: (() => void) | null = null;
  private readonly view: IPrimitivePaneView;

  constructor() {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    this.view = { zOrder: () => "bottom", renderer: () => renderer };
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this.chart = param.chart;
    this.requestUpdate = param.requestUpdate;
  }

  detached(): void {
    this.chart = null;
    this.requestUpdate = null;
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [this.view];
  }

  updateAllViews(): void {}

  setBars(bars: readonly { session: string }[]): void {
    this.runs = sessionRuns(bars);
    this.requestUpdate?.();
  }

  private draw(target: DrawTarget): void {
    if (!this.chart) return;
    const scale = this.chart.timeScale();
    // logicalToCoordinate returns 0 for fractional positions in 5.2.1 (F-008),
    // so use whole bar positions and add half a bar spacing.
    const origin = scale.logicalToCoordinate(0 as never);
    const next = scale.logicalToCoordinate(1 as never);
    if (origin === null || next === null) return;
    const half = (next - origin) / 2;
    target.useBitmapCoordinateSpace(({ context, bitmapSize, horizontalPixelRatio }) => {
      context.fillStyle = ethShade();
      for (const [first, last] of this.runs) {
        const left = scale.logicalToCoordinate(first as never);
        const right = scale.logicalToCoordinate(last as never);
        if (left === null || right === null) continue;
        const x0 = Math.round((left - half) * horizontalPixelRatio);
        const x1 = Math.round((right + half) * horizontalPixelRatio);
        if (x1 < 0 || x0 > bitmapSize.width) continue;
        context.fillRect(x0, 0, x1 - x0, bitmapSize.height);
      }
    });
  }
}
