import type { Freshness } from "../api";
import { formatIso, type Zone } from "../format";

interface Props {
  freshness: Freshness | null;
  unreachable?: boolean;
  zone: Zone;
  id?: string;
}

/** Constraint 1: always show data-as-of and staleness; red when over the limit. */
export function FreshnessBadge({ freshness, unreachable = false, zone, id = "freshness" }: Props) {
  if (unreachable) {
    return (
      <div id={id} className="badge stale" role="status">
        UNKNOWN · cannot reach the backend, data on screen may be old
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
  return (
    <div id={id} className={`badge ${freshness.status}`} role="status" title={freshness.message}>
      {label} · data as of {formatIso(freshness.data_as_of, zone)}
      <span className="more">{` · staleness ${Math.round(freshness.staleness_minutes ?? 0)} min${market}`}</span>
    </div>
  );
}
