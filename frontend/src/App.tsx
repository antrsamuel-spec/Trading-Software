import { useEffect, useState } from "react";

import { ApiError, api, type Meta, type StrategiesResponse } from "./api";
import { BacktestTab } from "./components/BacktestTab";
import { BuilderTab } from "./components/BuilderTab";
import { ChartTab } from "./components/ChartTab";
import { OptimizeTab } from "./components/OptimizeTab";
import { PortfolioTab } from "./components/PortfolioTab";
import { ResearchTab } from "./components/ResearchTab";
import type { Definition } from "./builder";
import { RobustnessTab } from "./components/RobustnessTab";
import { ZONES, type Zone } from "./format";
import type { RobustnessSeed, Setup } from "./setup";

type Tab = "chart" | "research" | "builder" | "backtest" | "optimize" | "robustness" | "portfolio";

const TABS: { id: Tab; label: string }[] = [
  { id: "chart", label: "Chart" },
  { id: "research", label: "Research" },
  { id: "builder", label: "Builder" },
  { id: "backtest", label: "Backtest" },
  { id: "optimize", label: "Optimize" },
  { id: "robustness", label: "Robustness" },
  { id: "portfolio", label: "Portfolio" },
];

export function App() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [strategies, setStrategies] = useState<StrategiesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("chart");
  const [zone, setZone] = useState<Zone>("America/Chicago");
  // A setup handed from Backtest to Optimize; the version makes every hand-over count, even a repeat.
  const [seed, setSeed] = useState<{ setup: Setup; version: number } | null>(null);
  const [backtestSeed, setBacktestSeed] = useState<{ setup: Setup; version: number } | null>(null);
  const [builderSeed, setBuilderSeed] = useState<{ definition: Definition; version: number } | null>(null);
  const [legSeed, setLegSeed] = useState<{ setup: Setup; version: number } | null>(null);
  const reloadStrategies = async () => setStrategies(await api.strategies());
  const [robustSeed, setRobustSeed] = useState<{ value: RobustnessSeed; version: number } | null>(null);
  const testRobustness = (value: RobustnessSeed) => {
    setRobustSeed((previous) => ({ value, version: (previous?.version ?? 0) + 1 }));
    setTab("robustness");
  };

  useEffect(() => {
    Promise.all([api.meta(), api.strategies()])
      .then(([m, s]) => {
        setMeta(m);
        setStrategies(s);
      })
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : String(e)));
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <strong className="brand">Futures Research</strong>
        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <label>
          Time zone
          <select id="timezone" value={zone} onChange={(e) => setZone(e.target.value as Zone)}>
            {ZONES.map((z) => (
              <option key={z.value} value={z.value}>
                {z.label}
              </option>
            ))}
          </select>
        </label>
      </header>

      {error && (
        <div id="banner" className="banner" role="alert">
          {error}
        </div>
      )}

      {meta && strategies && (
        <>
          <section className="tab-panel" hidden={tab !== "chart"}>
            <ChartTab meta={meta} zone={zone} visible={tab === "chart"} />
          </section>
          <section className="tab-panel scroll" hidden={tab !== "research"}>
            <ResearchTab meta={meta} zone={zone} onUseInBuilder={(definition) => {
              setBuilderSeed((previous) => ({ definition, version: (previous?.version ?? 0) + 1 }));
              setTab("builder");
            }} />
          </section>
          <section className="tab-panel scroll" hidden={tab !== "builder"}>
            <BuilderTab meta={meta} strategies={strategies} onSaved={reloadStrategies} seed={builderSeed}
              onBacktest={(setup) => {
                setBacktestSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("backtest");
              }}
              onOptimize={(setup) => {
                setSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("optimize");
              }} />
          </section>
          <section className="tab-panel scroll" hidden={tab !== "backtest"}>
            <BacktestTab meta={meta} strategies={strategies} zone={zone}
              onOptimize={(setup) => {
                setSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("optimize");
              }}
              onRobustness={testRobustness} seed={backtestSeed}
              onPortfolio={(setup) => {
                setLegSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("portfolio");
              }} />
          </section>
          <section className="tab-panel scroll" hidden={tab !== "optimize"}>
            <OptimizeTab meta={meta} strategies={strategies} zone={zone} seed={seed} onRobustness={testRobustness} />
          </section>
          <section className="tab-panel scroll" hidden={tab !== "portfolio"}>
            <PortfolioTab meta={meta} strategies={strategies} zone={zone} legSeed={legSeed} />
          </section>
          <section className="tab-panel scroll" hidden={tab !== "robustness"}>
            <RobustnessTab meta={meta} strategies={strategies} zone={zone} seed={robustSeed} />
          </section>
        </>
      )}

      <footer className="disclaimer muted">Research and education only. Not trading advice.</footer>
    </div>
  );
}
