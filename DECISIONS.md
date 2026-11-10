# Decisions Log

Every non-obvious choice and why. Each decision is a short note in `Notes/Decisions/`; this page is the index. Newest at the bottom. The timing of the work itself is in [[Timeline]].

| ID | Decision | Why, in one line | Status |
|---|---|---|---|
| [[D-001 Data sources\|D-001]] | yfinance default, Databento only when chosen | Runs with no key; never spends money unasked | Active |
| [[D-002 Static page instead of React + Vite + TypeScript\|D-002]] | Plain HTML/JS page, no build step | node_modules would flood OneDrive and the vault | Active |
| [[D-003 Lightweight Charts 5.2.1, vendored\|D-003]] | Chart library stored in `web/vendor/` | Pinned, offline, integrity-checked | Active |
| [[D-004 Working state lives outside OneDrive\|D-004]] | Cache and environment in `%LOCALAPPDATA%` | OneDrive churn and file locks | Active |
| [[D-005 Cache format and partitioning\|D-005]] | Parquet per source/symbol/interval/UTC day | Re-requests hit the cache; final days never refetched | Active |
| [[D-006 Only completed bars are stored or shown\|D-006]] | Drop forming bars and Yahoo's newest row | Yahoo's last row keeps changing | Active |
| [[D-007 Difference back-adjustment\|D-007]] | Shift older prices by the roll difference | Keeps every real point move | Active |
| [[D-008 Roll on the Monday before the third Friday\|D-008]] | Switch at Sunday 17:00 CT before that Monday | CME's published rule, per two sources | Active |
| [[D-009 Session definitions; holidays not modelled\|D-009]] | Sessions by bar open; holidays not modelled | Safe direction: extra warnings | Holidays part superseded by D-020 |
| [[D-010 Freshness is measured against the market\|D-010]] | Staleness vs last open-market moment | "Relative to the market" | Active |
| [[D-011 Yahoo limits enforced before requesting\|D-011]] | 1m 29d, 5m/15m 59d, 1h 729d | Over-limit returns empty, not an error | Active |
| [[D-012 Display time zones use formatters, not shifted timestamps\|D-012]] | Formatters, never shifted times | DST duplicates break the chart | Active |
| [[D-013 Dependencies\|D-013]] | Eight direct deps, all pins exact | Reproducibility | Active, updated 2026-11-09 |
| [[D-014 ES tick value and point value are separate\|D-014]] | tick $12.50, point $50 | Brief's "$12.50 point" would be 4x wrong | Active, owner confirmed 2026-11-10 |
| [[D-015 Databento cost guard\|D-015]] | Refuse requests over $1 | No accidental bills | Active |
| [[D-016 Invalid bars are dropped, never repaired\|D-016]] | Drop and log bad rows | Don't hide data problems | Active |
| [[D-017 Symbols limited to four equity index futures\|D-017]] | ES, NQ, YM, RTY | Shared session and roll rules | Active |
| [[D-018 Documentation system\|D-018]] | `notelog.py` measures every change | Can't forget a file | Active, see D-027 |
| [[D-019 No git repository yet\|D-019]] | No git yet | Not requested; OneDrive risk | Active |
| [[D-020 Holiday calendar from secondary sources\|D-020]] | Holiday hours from 3 agreeing sites | CME page unreachable; fewer false warnings | Active, needs CME check |
| [[D-021 Provisional bars from completed 5m bars\|D-021]] | Forming 15m/1h bar shown, faded | 1h chart otherwise near the 60-min limit | Active |
| [[D-022 Yahoo per-contract source\|D-022]] | Back-adjusted series from Yahoo contracts | Free; checks the December roll on real data | Active |
| [[D-023 Yahoo's own rolls are recorded and marked\|D-023]] | Known Yahoo roll jumps marked on chart | 67.5-point fake move in default chart | Active |
| [[D-024 Gap report counts, never fills\|D-024]] | Missing bars reported, not invented | Verifiability | Active |
| [[D-025 Environment rebuilt from empty when pins change\|D-025]] | Clean rebuild on pin change | Removed packages can't linger | Active |
| [[D-026 Session shading drawn as a chart primitive\|D-026]] | Solid bands behind candles | Histogram hack drew stripes | Active |
| [[D-027 One note per item, indexes regenerated\|D-027]] | Short notes plus generated indexes | Owner: keep notes short and organized | Active |
