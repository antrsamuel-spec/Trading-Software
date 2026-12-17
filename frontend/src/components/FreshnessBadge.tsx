import type { Freshness } from "../api";
import { formatIso, type Zone } from "../format";

interface Props {
  freshness: Freshness | null;
  unreachable?: boolean;
  zone: Zone;
  id?: string;
  /** More about the data (continuity, data check), shown on pointing. */
  detail?: string;
}

/** Constraint 1: always show data-as-of and staleness; red when over the limit. */
export function FreshnessBadge({ freshness, unreachable = false, zone, id = "freshness", detail }: Props) {
  if (unreachable) {
    return (
      <div id={id} className="badge stale" role="status" title="Cannot reach the engine: the data on screen may be old">
        <span className="badge-full">UNKNOWN · cannot reach the backend, data on screen may be old</span><span className="badge-short" aria-hidden="true">UNKNOWN</span>
      </div>
    );
  }
  if (!freshness || freshness.status === "no_data" || !freshness.data_as_of) {
    return (
      <div id={id} className="badge nodata" role="status">
        {freshness ? "NO DATA" : "Loading…"}
      </div>
    );
  }
  const label = freshness.status === "fresh" ? "FRESH" : "STALE";
  const market = freshness.market_open ? "" : " · market closed";
  const minutes = Math.round(freshness.staleness_minutes ?? 0);
  return (
    <div id={id} className={`badge ${freshness.status}`} role="status" title={[`${label} · data as of ${formatIso(freshness.data_as_of, zone)}`, freshness.message, detail].filter(Boolean).join("\n")}>
      {/* The full text everywhere; a chart's bar shows only the age (D-132). */}
      <span className="badge-full">{`${label} · data as of ${formatIso(freshness.data_as_of, zone)} · staleness ${minutes} min${market}`}</span>
      <span className="badge-short" aria-hidden="true">{label === "FRESH" ? `${minutes} min` : `STALE · ${minutes} min`}</span>
    </div>
  );
}
