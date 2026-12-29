/** The desktop's part of the top bar: the coin of the window in front, and the list of saved desktops (D-193). */
import type { Meta } from "../api";
import { TickerSearch } from "../components/TickerSearch";
import { DESKS } from "./desks";
import { useTerminal } from "./parts";
import { deleteDesktop, loadSymbol, MAIN, openCells, openDesktop, openReady, renameDesktop, saveAsDesktop } from "./store";

export function DeskBar({ meta }: { meta: Meta }) {
  const s = useTerminal(), open = openCells(s);
  const symbol = open.includes(s.active) ? s.panels[s.active]!.symbol : s.kept.symbol;
  const now = s.desktops.find((d) => d.id === s.current);
  const choose = (v: string) => {
    if (v === "save") { const name = window.prompt("Name for the new desktop:", "My desktop"); if (name) saveAsDesktop(name); }
    else if (v === "rename" && now) { const name = window.prompt("New name:", now.name); if (name) renameDesktop(now.id, name); }
    else if (v === "delete" && now) { if (window.confirm(`Delete the desktop "${now.name}"?`)) deleteDesktop(now.id); }
    else if (v.startsWith("ready:")) openReady(v.slice(6));
    else openDesktop(v);
  };
  const ready = DESKS.filter((d) => !s.desktops.some((x) => x.id === `ready-${d.id}`));
  return (
    <>
      <div className="desk-coin" title="The coin of the window in front, and of windows linked to it">
        <TickerSearch id="desk-coin" symbols={meta.symbols} value={symbol} onChange={(x) => loadSymbol(s.active, x)} />
      </div>
      <select id="desk-select" className="desk-select" aria-label="Desktop" title="Your desktops. Changes to one are kept by themselves" value={s.current} onChange={(e) => choose(e.target.value)}>
        <option value={MAIN}>Main (empty)</option>
        {s.desktops.length > 0 && <optgroup label="Your desktops">{s.desktops.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>}
        {ready.length > 0 && <optgroup label="Ready-made">{ready.map((d) => <option key={d.id} value={`ready:${d.id}`} title={d.about}>{d.name}</option>)}</optgroup>}
        <optgroup label="This desktop">
          <option value="save">Save as a new desktop…</option>
          {now && <option value="rename">Rename…</option>}
          {now && <option value="delete">Delete…</option>}
        </optgroup>
      </select>
    </>
  );
}
