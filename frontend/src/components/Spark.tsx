/** A small line without scales: the shape of the past, beside a number that says the rest. */
export function Spark({ values, width = 84, height = 20, title }: { values: readonly number[]; width?: number; height?: number; title?: string }) {
  if (values.length < 2) return null;
  const low = Math.min(...values), high = Math.max(...values), x = (k: number) => 1 + k / (values.length - 1) * (width - 4), y = (v: number) => 2 + (high > low ? (high - v) / (high - low) : 0.5) * (height - 4), last = values.length - 1;
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title ?? "Way of the past"}>
      <polyline points={values.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} /><circle cx={x(last)} cy={y(values[last]!)} r={1.8} />
    </svg>
  );
}
