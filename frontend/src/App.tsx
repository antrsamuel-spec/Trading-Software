import { BackupReminder } from "./components/BackupReminder";
import { moved, ordered, useReorder } from "./reorder";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { AcademyTab, type AcademyRoute } from "./academy/AcademyTab";
import type { DemoResult } from "./academy/demos";
import { AcademyNavContext, type AcademyNav } from "./academy/guide";
import { GuideCard } from "./academy/GuideCard";
import { LESSON_BY_ID } from "./academy/lessons";
import { lessonStops, tourTarget } from "./academy/parse";
import { progress } from "./academy/progress";
import { AppearanceTab } from "./components/AppearanceTab";
import { engineReady, connectMarkets, startEngine, useEngineStatus } from "./engine/client";
import { EngineBanner } from "./engine/EngineBanner";
import { LegalContext, loadLegalState, type LegalState } from "./legal/access";
import { LegalTab } from "./legal/LegalTab";
import { FirstVisitNotice, LegalFooter } from "./legal/Notices";

import { createPortal } from "react-dom";

import { ApiError, api, type AccessInfo, type LegalInfo, type Meta, type StrategiesResponse } from "./api";
import { BacktestModes } from "./components/BacktestModes";
import { BuilderTab } from "./components/BuilderTab";
import { NextEvent } from "./components/CalendarTab";
import { AlarmCenter } from "./components/AlarmCenter";
import { DataHealth } from "./components/DataHealth";
import { PriceStrip } from "./components/PriceStrip";
import { Guard } from "./components/Guard";
import { loadNewsSettings, NewsAlerts, NewsTab, saveNewsSettings, type NewsSettings } from "./components/NewsTab";
import { OptimizeTab } from "./components/OptimizeTab";
import { PortfolioTab } from "./components/PortfolioTab";
import { onCondition } from "./lab";
import { ResearchModes, type ResearchMode } from "./components/ResearchModes";
import type { Definition } from "./builder";
import { BrandMark, ICONS } from "./components/Icons";
import { belongs, type Place, placeOf } from "./account/places";
import { StartPage } from "./account/StartPage";
import { RobustnessTab } from "./components/RobustnessTab";
import { ZONES, type Zone } from "./format";
import { setHomes } from "./homeHours";
import { setSplits } from "./live/splits";
import type { RobustnessSeed, Setup } from "./setup";
import { runKept } from "./options/record";
import { CommandLine } from "./terminal/CommandLine";
import { parseCommand } from "./terminal/command";
import { pickMenu, place as placeCommand, remember, showAlone, terminal } from "./terminal/store";
import { TerminalTab } from "./terminal/TerminalTab";
import { frontTool, openTool, shownTools, subscribeTerminal } from "./terminal/store";
import { isTool, toolBox, type ToolId } from "./terminal/tools";
import { applyAppearance, loadAppearance, ThemeVersionContext, themeVersion, type Appearance } from "./theme";
import { coinName } from "./tickers";

type Tab = "terminal" | "news" | "research" | "builder" | "backtest" | "optimize" | "robustness" | "portfolio" | "legal" | "academy" | "appearance";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "terminal", label: "Desktop", hint: "Charts and every market page, each in its own window" },
  { id: "news", label: "News", hint: "Latest headlines and the event calendar" },
  { id: "research", label: "Research", hint: "Does a signal predict anything?" },
  { id: "builder", label: "Builder", hint: "Build your own strategy" },
  { id: "backtest", label: "Backtest", hint: "Test a strategy on past data" },
  { id: "optimize", label: "Optimize", hint: "Compare settings, in-sample and unseen" },
  { id: "robustness", label: "Robustness", hint: "Skill, luck or fragile?" },
  { id: "portfolio", label: "Portfolio", hint: "Strategies together" },
  { id: "legal", label: "Legal", hint: "Imprint, terms, privacy and licences" },
  { id: "academy", label: "Academy", hint: "Learn trading and every tool, step by step" },
  { id: "appearance", label: "Appearance", hint: "Layout, colours, name" },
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
  // Where you are (D-138): null is the start page. The browser keeps it per history entry, so "back" and "reload" work.
  const [tab, showTab] = useState<Tab | null>(() => { const t = (history.state as { tab?: Tab } | null)?.tab; return isTool(t) ? "terminal" : TABS.some((x) => x.id === t) ? t! : null; });
  const [place, setPlace] = useState<Place | null>(() => (tab && placeOf(tab)) ?? (history.state as { place?: Place } | null)?.place ?? null);
  const here = useRef({ tab, place });
  const setTab = useCallback((wanted: Tab | null) => {
    // The tools are windows of the desktop: asking for one opens or raises its window there.
    if (isTool(wanted)) openTool(wanted);
    const next = isTool(wanted) ? "terminal" : wanted;
    const was = here.current, to = next === null ? null : placeOf(next) ?? was.place;
    if (next === was.tab) return;
    here.current = { tab: next, place: to };
    // Another place, or the start page, is a step for the "back" button; a tab inside a place is not.
    history[to !== was.place || next === null || was.tab === null ? "pushState" : "replaceState"]({ tab: next, place: to }, "");
    showTab(next); setPlace(to);
  }, []);
  useEffect(() => {
    const step = (e: PopStateEvent) => { const s = (e.state ?? {}) as { tab?: Tab; place?: Place }; here.current = { tab: s.tab ?? null, place: s.place ?? null }; showTab(s.tab ?? null); setPlace(s.place ?? null); setGuide(null); };
    window.addEventListener("popstate", step);
    return () => window.removeEventListener("popstate", step);
  }, []);
  const [zone, setZone] = useState<Zone>("America/Chicago");
  // A setup handed from Backtest to Optimize; the version makes every hand-over count, even a repeat.
  const [seed, setSeed] = useState<{ setup: Setup; version: number } | null>(null);
  const [backtestSeed, setBacktestSeed] = useState<{ setup: Setup; version: number } | null>(null);
  const [builderSeed, setBuilderSeed] = useState<{ definition: Definition; version: number } | null>(null);
  useEffect(() => onCondition(() => setTab("research")), [setTab]);
  const [researchPart, setResearchPart] = useState<{ mode: ResearchMode; key: number } | null>(null);
  const [legSeed, setLegSeed] = useState<{ setup: Setup; version: number } | null>(null);
  const reloadStrategies = async () => setStrategies(await api.strategies());
  const [robustSeed, setRobustSeed] = useState<{ value: RobustnessSeed; version: number } | null>(null);
  // Academy (D-090): the open lesson, and the guide walking through its demonstrations.
  const [academy, setAcademy] = useState<AcademyRoute>({ lesson: null, step: 0 });
  const [guide, setGuide] = useState<{ lesson: string; index: number } | null>(null);
  const [demoResult, setDemoResult] = useState<{ key: string; result: DemoResult | "loading" } | null>(null);
  const guideLesson = guide ? LESSON_BY_ID.get(guide.lesson) : undefined;
  const guideStops = useMemo(() => (guideLesson ? lessonStops(guideLesson) : []), [guideLesson]);
  const guideStop = guide ? guideStops[guide.index]?.stop : undefined;
  const demoKey = guide && guideStop?.kind === "chart" ? `${guide.lesson}:${guide.index}` : null;
  const demo = useMemo(() => (demoKey && guideStop?.kind === "chart" ? { stop: guideStop, key: demoKey } : null), [demoKey, guideStop]);
  // A tour stop may need another chart type on screen: handed over once per visit to the stop.
  const tourView = useMemo(() => (guide && guideStop?.kind === "tour" && guideStop.view ? { key: `${guide.lesson}:${guide.index}`, view: guideStop.view } : null), [guide, guideStop]);
  // A stop on the price chart needs a chart window to point into.
  const tourChart = guide && guideStop?.kind === "tour" && guideStop.tab === "chart" ? `${guide.lesson}:${guide.index}` : null;
  // Or a page of the desktop (D-144): opened once per visit to the stop, as soon as the markets are known.
  const tourRun = guide && guideStop?.kind === "tour" ? guideStop.run : null, tourKey = tourRun ? `${guide!.lesson}:${guide!.index}` : null, symbols = meta?.symbols, known = symbols !== undefined;
  useEffect(() => {
    if (!tourKey || !tourRun || !symbols) return;
    const p = parseCommand(tourRun, symbols);
    if (p.ok && "command" in p) showAlone(p.command);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourKey, known]);
  const showStop = useCallback((lesson: string, index: number) => {
    const target = LESSON_BY_ID.get(lesson);
    const stop = target ? lessonStops(target)[index]?.stop : undefined;
    if (!stop) return;
    setGuide({ lesson, index });
    // "chart" is what older lessons call the price chart: it is a window of the desktop now.
    setTab((stop.kind === "chart" || stop.tab === "chart" ? "terminal" : stop.tab) as Tab);
  }, [setTab]);
  const academyNav: AcademyNav = useMemo(() => ({
    openLesson: (id, step) => {
      setGuide(null);
      const p = progress();
      setAcademy({ lesson: id, step: step ?? (p.done[id] ? 0 : p.step[id] ?? 0) });
      setTab("academy");
    },
    startGuide: showStop,
  }), [showStop, setTab]);
  const [news, setNews] = useState<NewsSettings>(loadNewsSettings);
  const changeNews = (s: NewsSettings) => { saveNewsSettings(s); setNews(s); };
  // For scripts/ui_check.mjs: walks through every guided stop. Only opens lessons in this page.
  useEffect(() => {
    (window as unknown as { __academy: unknown }).__academy = { open: academyNav.openLesson, show: showStop,
      stops: (id: string) => lessonStops(LESSON_BY_ID.get(id)!).map(({ stop }) => ({ kind: stop.kind, target: stop.kind === "tour" ? tourTarget(stop, terminal().active) : null })) };
  }, [academyNav, showStop]);
  // Legal (D-091): how the server sees this browser, the operator details, and which text is open.
  const [legalInfo, setLegalInfo] = useState<{ access: AccessInfo | null; legal: LegalInfo | null }>({ access: null, legal: null });
  const [legalDoc, setLegalDoc] = useState("overview");
  const refreshLegal = useCallback(async () => setLegalInfo(await loadLegalState()), []);
  // The engine starts with the page (D-092); legal texts need no market data.
  const engine = useEngineStatus();
  useEffect(() => { startEngine(); void engineReady().then(refreshLegal).catch(() => {}); }, [refreshLegal]);
  // Market data only after the visitor confirmed the notice, which says their browser contacts Binance, Deribit and Bluesky (D-094).
  const [consented, setConsented] = useState(false);
  const [charted, setCharted] = useState<string[] | null>([]);
  const [pick, setPick] = useState<{ symbol: string; key: number } | null>(null);
  const legalState: LegalState = useMemo(() => ({
    ...legalInfo,
    refresh: refreshLegal,
    openLegal: (id: string) => { setGuide(null); setLegalDoc(id); setTab("legal"); },
  }), [legalInfo, refreshLegal, setTab]);
  const onDemo = useCallback((key: string, result: DemoResult | "loading") => setDemoResult({ key, result }), []);
  const testRobustness = (value: RobustnessSeed) => {
    setRobustSeed((previous) => ({ value, version: (previous?.version ?? 0) + 1 }));
    setTab("robustness");
  };

  useEffect(() => {
    if (!consented) return;
    let gone = false, timer = 0, tries = 0;
    const read = () => Promise.all([api.meta(), api.strategies()]).then(([m, s]) => {
      if (gone) return;
      setHomes(m.home_markets);
      setSplits(m.splits, m.splits_checked_until, new Set(m.symbols.flatMap((s) => (s.home_market && s.binance_symbol ? [s.binance_symbol] : []))));
      setMeta(m);
      setStrategies(s);
    });
    // Without a connection the app starts with Bitcoin and Ether, and asks again by itself until the list arrives (F-116).
    const connect = async () => {
      let problem: string | null = null;
      try { await connectMarkets(); } catch (e) {
        problem = `Could not load the list of markets from Binance: ${e instanceof Error ? e.message : String(e)}. `
          + "Check the connection; Binance's services are not available in some countries (Legal → Data sources). Bitcoin and Ether remain listed, and the app keeps trying.";
      }
      if (gone) return;
      if (problem) timer = window.setTimeout(() => void connect(), [10, 20, 40, 60][Math.min(tries, 3)]! * 1000);
      try {
        if (!problem || tries === 0) await read();
        if (!gone) setError(problem);
      } catch (e) { if (!gone) setError(e instanceof ApiError ? e.message : String(e)); }
      tries++;
    };
    void connect();
    return () => { gone = true; window.clearTimeout(timer); };
  }, [consented]);

  // The record of the open options (D-144), for the coins that were asked for.
  useEffect(() => { if (consented) runKept(); }, [consented]);

  // The command line (D-123). Some functions open a tab; the others run on the desktop, in a new window when `fresh`.
  const runCommand = useCallback((text: string, fresh = false): string | null => {
    if (!symbols) return "The list of markets is still loading.";
    const p = parseCommand(text, symbols), { active } = terminal();
    if (!p.ok) return p.message;
    if ("pick" in p) return pickMenu(active, p.pick) ? null : `The active panel has no line ${p.pick}.`;
    const { symbol, fn } = p.command;
    remember(text);
    setGuide(null);
    if (fn?.tab) {
      if (isTool(fn.tab)) openTool(fn.tab, fn.code);
      if (symbol) setPick((was) => ({ symbol, key: (was?.key ?? 0) + 1 }));
      if (fn?.part) setResearchPart((was) => ({ mode: fn.part as ResearchMode, key: (was?.key ?? 0) + 1 }));
      setTab((isTool(fn.tab) ? "terminal" : fn.tab) as Tab);
    } else {
      placeCommand(p.command, fresh);
      setTab("terminal");
    }
    return null;
  }, [symbols, setTab]);
  const openNew = useCallback((text: string) => { runCommand(text, true); }, [runCommand]);
  const runHere = useCallback((text: string) => { runCommand(text); }, [runCommand]);
  // The desktop starts when it is first opened; its windows then stay as they are.
  const [terminalUsed, setTerminalUsed] = useState(false);
  useEffect(() => { if (tab === "terminal") setTerminalUsed(true); }, [tab]);

  const inSight = useSyncExternalStore(subscribeTerminal, shownTools), front = useSyncExternalStore(subscribeTerminal, frontTool);
  const showing = (id: ToolId) => tab === "terminal" && inSight.split(",").includes(id);
  const selected: Tab | null = tab === "terminal" ? front ?? "terminal" : tab;
  const current = TABS.find((x) => x.id === selected);
  /** A tool's screen, built from the start into the box that its window shows. */
  const tool = (id: ToolId, label: string, screen: () => ReactNode) => createPortal(<Guard label={label}>{screen()}</Guard>, toolBox(id), id);
  // The sections can be dragged into another order (D-173); Legal and Appearance stay at the end.
  const fixed = (id: Tab) => id === "legal" || id === "appearance";
  const inPlace = TABS.filter((t) => belongs(t.id, place));
  const movable = ordered(inPlace.filter((t) => !fixed(t.id)).map((t) => t.id), appearance.order);
  // The fixed sections keep their own places; the others fill the rest in the user's order.
  let taken = 0;
  const listed = inPlace.map((t) => { if (fixed(t.id)) return t; const id = movable[taken++]; return inPlace.find((x) => x.id === id)!; });
  const shiftSection = (id: string, to: number) => {
    // The order covers every section, so moving one in one place keeps the others' places.
    const all = ordered(TABS.filter((t) => !fixed(t.id)).map((t) => t.id), appearance.order);
    const target = movable[Math.max(0, Math.min(movable.length - 1, to))]!;
    changeAppearance({ ...appearance, order: moved(all, all.indexOf(id as Tab), all.indexOf(target)) });
  };
  const dragSection = useReorder("section", (id, over) => { if (movable.includes(over as Tab)) shiftSection(id, movable.indexOf(over as Tab)); });
  const nav = (
    <nav className="tabs" role="tablist" aria-orientation={appearance.layout === "tabs" ? "horizontal" : "vertical"}>
      <button type="button" id="go-start" title="Start page: choose the Desktop or the Academy" onClick={() => setTab(null)}>
        {ICONS.start}
        <span>Start</span>
        <span className="tab-hint">Desktop or Academy</span>
      </button>
      {listed.map((t) => (
        <button
          key={t.id}
          id={`tab-${t.id}`}
          type="button"
          role="tab"
          className={t.id === "appearance" ? "settings" : t.id === "academy" ? "academy" : t.id === "legal" ? "legal" : undefined}
          aria-selected={selected === t.id}
          title={fixed(t.id) ? `${t.label}: ${t.hint}` : `${t.label}: ${t.hint} (drag to move)`}
          onClick={() => setTab(t.id)}
          {...(fixed(t.id) ? {} : dragSection(t.id))}
          onKeyDown={(e) => {
            const step = e.altKey && !fixed(t.id) ? ({ ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 } as Record<string, number>)[e.key] : undefined;
            if (step) { e.preventDefault(); shiftSection(t.id, movable.indexOf(t.id) + step); }
          }}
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
    <AcademyNavContext.Provider value={academyNav}>
    <LegalContext.Provider value={legalState}>
    <div className={tab ? "app" : "app at-start"}>
      {tab && appearance.layout !== "tabs" && (
        <aside className="ribbon" aria-label="Sections">
          <div className="ribbon-brand" title="OBRIUM"><BrandMark /></div>
          {nav}
        </aside>
      )}
      {/* "arriving": a shown section comes forward out of a little depth (D-140). */}
      <div className="main arriving">
      {/* Names that the rule editors offer where a rule looks at another market (D-150). */}
      {meta && <datalist id="market-names">{meta.symbols.map((x) => <option key={x.symbol} value={x.symbol}>{coinName(x)}</option>)}</datalist>}
      {!tab && <StartPage name={appearance.name} onGo={setTab} onAppearance={() => setTab("appearance")} />}
      <header className="topbar" hidden={!tab}>
        <h1 className="sr-only">{current?.label}</h1>
        {appearance.layout === "tabs" && nav}
        {consented && meta && <CommandLine symbols={meta.symbols} inTerminal={tab === "terminal"} onRun={runCommand} />}
        {/* A section's own buttons, where the layout puts them in this bar (D-172). */}
        <span id="topbar-tools" className="topbar-tools" />
        <span className="grow" />
        {consented && meta && <PriceStrip charted={charted ?? []} place={tab !== "terminal" ? "other" : charted ? "chart" : "terminal"} symbols={meta.symbols} title="OBRIUM"
          onPick={(symbol) => { setPick((p) => ({ symbol, key: (p?.key ?? 0) + 1 })); setTab("terminal"); }} />}
        {consented && <DataHealth />}
        {consented && meta && <AlarmCenter symbols={meta.symbols} zone={zone}
          onPick={(symbol) => { setPick((p) => ({ symbol, key: (p?.key ?? 0) + 1 })); setTab("terminal"); }} />}
        {consented && <NextEvent onOpen={() => setTab("news")} />}
          <select id="timezone" aria-label="Time zone" title="Time zone of every time in the app" value={zone} onChange={(e) => setZone(e.target.value as Zone)}>
            {ZONES.map((z) => (
              <option key={z.value} value={z.value}>
                {z.label}
              </option>
            ))}
          </select>
      </header>

      <EngineBanner status={engine} waitingForConsent={engine.state === "ready" && !consented} />
      {error && (
        <div id="banner" className="banner" role="alert">
          {error}
        </div>
      )}

      {meta && strategies && (
        <>
          <section className="tab-panel" hidden={tab !== "terminal"}>
        <Guard label="The Desktop tab">
            {terminalUsed && <TerminalTab meta={meta} zone={zone} visible={tab === "terminal"} onRun={runHere} onOpen={openNew} demo={demo} tourView={tourView} tourChart={tourChart}
              execution={strategies.execution_defaults} onDemo={onDemo} onCharted={setCharted} pick={pick} />}</Guard>
      </section>
          {tool("research", "The Research window", () => (
            <ResearchModes meta={meta} zone={zone} open={researchPart} target={guideStop?.kind === "tour" && guideStop.tab === "research" ? guideStop.target : null} onUseInBuilder={(definition) => {
              setBuilderSeed((previous) => ({ definition, version: (previous?.version ?? 0) + 1 }));
              setTab("builder");
            }} />
          ))}
          {tool("builder", "The Builder window", () => (
            <BuilderTab meta={meta} strategies={strategies} onSaved={reloadStrategies} seed={builderSeed}
              onBacktest={(setup) => {
                setBacktestSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("backtest");
              }}
              onOptimize={(setup) => {
                setSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("optimize");
              }} />
          ))}
          {tool("backtest", "The Backtest window", () => (
            <BacktestModes meta={meta} strategies={strategies} zone={zone}
              target={guideStop?.kind === "tour" && guideStop.tab === "backtest" ? guideStop.target : null}
              onOptimize={(setup) => {
                setSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("optimize");
              }}
              onRobustness={testRobustness} seed={backtestSeed}
              onPortfolio={(setup) => {
                setLegSeed((previous) => ({ setup, version: (previous?.version ?? 0) + 1 }));
                setTab("portfolio");
              }} />
          ))}
          {tool("optimize", "The Optimize window", () => (
            <OptimizeTab meta={meta} strategies={strategies} zone={zone} seed={seed} onRobustness={testRobustness} />
          ))}
          {tool("portfolio", "The Portfolio window", () => (
            <PortfolioTab meta={meta} strategies={strategies} zone={zone} legSeed={legSeed} />
          ))}
          {tool("robustness", "The Robustness window", () => (
            <RobustnessTab meta={meta} strategies={strategies} zone={zone} seed={robustSeed} />
          ))}

        </>
      )}

      {tool("news", "The News window", () => (consented ? <NewsTab zone={zone} active={showing("news")} settings={news} onSettings={changeNews} />
            : <div className="panel"><p className="muted">News and calendar load after you confirm the notice.</p></div>))}
      <section className="tab-panel scroll" id="legal-panel" hidden={tab !== "legal"}>
        <Guard label="The Legal page">
        <LegalTab doc={legalDoc} onDoc={setLegalDoc} /></Guard>
      </section>
      <section className="tab-panel scroll" id="academy-panel" hidden={tab !== "academy"}>
        <Guard label="The Academy">
        <AcademyTab route={academy} visible={tab === "academy"} onRoute={(r) => { setGuide(null); setAcademy(r); }} /></Guard>
      </section>
      {guide && guideLesson && (
        <GuideCard lesson={guideLesson} stops={guideStops} index={guide.index} activeTab={tab ?? ""}
          result={demoKey && demoResult?.key === demoKey ? demoResult.result : null}
          onIndex={(i) => showStop(guide.lesson, i)}
          onLesson={() => academyNav.openLesson(guide.lesson, guideStops[guide.index]?.step ?? 0)}
          onClose={() => setGuide(null)} />
      )}
      <section className="tab-panel scroll" hidden={tab !== "appearance"}>
        <AppearanceTab appearance={appearance} onChange={changeAppearance} />
      </section>
      {consented && <NewsAlerts settings={news} zone={zone} onOpen={() => setTab("news")} />}
      <LegalFooter />
      {consented && <BackupReminder />}
      <FirstVisitNotice onAccepted={() => setConsented(true)} />
      </div>
    </div>
    </LegalContext.Provider>
    </AcademyNavContext.Provider>
    </ThemeVersionContext.Provider>
  );
}
