import { useEffect, useState } from "react";

import { AppearanceTab } from "./components/AppearanceTab";

import { ApiError, api, type Meta, type StrategiesResponse } from "./api";
import { BacktestTab } from "./components/BacktestTab";
import { BuilderTab } from "./components/BuilderTab";
import { ChartTab } from "./components/ChartTab";
import { OptimizeTab } from "./components/OptimizeTab";
import { PortfolioTab } from "./components/PortfolioTab";
import { ResearchTab } from "./components/ResearchTab";
import type { Definition } from "./builder";
import { BrandMark, ICONS } from "./components/Icons";
import { RobustnessTab } from "./components/RobustnessTab";
import { ZONES, type Zone } from "./format";
import type { RobustnessSeed, Setup } from "./setup";
import { applyAppearance, loadAppearance, ThemeVersionContext, themeVersion, type Appearance } from "./theme";

type Tab = "chart" | "research" | "builder" | "backtest" | "optimize" | "robustness" | "portfolio" | "appearance";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "chart", label: "Chart", hint: "Candles, footprints and gamma levels" },
  { id: "research", label: "Research", hint: "Does a signal predict anything?" },
  { id: "builder", label: "Builder", hint: "Build your own strategy" },
  { id: "backtest", label: "Backtest", hint: "Test a strategy on past data" },
  { id: "optimize", label: "Optimize", hint: "Compare settings, in-sample and unseen" },
  { id: "robustness", label: "Robustness", hint: "Skill, luck or fragile?" },
  { id: "portfolio", label: "Portfolio", hint: "Strategies together" },
  { id: "appearance", label: "Appearance", hint: "Layout and colours" },
];

export function App() {
  const [meta, setMeta] = useState<Meta | null>(null);
  // Appearance (D-087): applied before the first paint in main.tsx; changes re-render everything.
  const [appearance, setAppearance] = useState<Appearance>(loadAppearance);
  const [version, setVersion] = useState(themeVersion);
  const changeAppearance = (next: Appearance) => {
    applyAppearance(next);
    setAppearance(next);
    setVersion(themeVersion());
  };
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

  const current = TABS.find((x) => x.id === tab)!;
  const nav = (
    <nav className="tabs" role="tablist" aria-orientation={appearance.layout === "tabs" ? "horizontal" : "vertical"}>
      {TABS.map((t) => (
        <button
          key={t.id}
          id={`tab-${t.id}`}
          type="button"
          role="tab"
          className={t.id === "appearance" ? "settings" : undefined}
          aria-selected={tab === t.id}
          title={`${t.label}: ${t.hint}`}
          onClick={() => setTab(t.id)}
        >
          {ICONS[t.id]}
          <span>{t.label}</span>
          <span className="tab-hint">{t.hint}</span>
        </button>
      ))}
    </nav>
  );

  return (
    <ThemeVersionContext.Provider value={version}>
    <div className="app">
      {appearance.layout !== "tabs" && (
        <aside className="ribbon" aria-label="Sections">
          <div className="ribbon-brand" title="Futures Research"><BrandMark /></div>
          {nav}
        </aside>
      )}
      <div className="main">
      <header className="topbar">
        <div className="title">
          <span className="brand">Futures<b>Research</b></span>
          <span className="crumb">/</span>
          <span className="page">{current.label}</span>
          <span className="page-hint">{current.hint}</span>
        </div>
        {appearance.layout === "tabs" && nav}
        <label className="zone">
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

      <section className="tab-panel scroll" hidden={tab !== "appearance"}>
        <AppearanceTab appearance={appearance} onChange={changeAppearance} />
      </section>
      <footer className="disclaimer muted">Research and education only · Not trading advice</footer>
      </div>
    </div>
    </ThemeVersionContext.Provider>
  );
}
