/** Which markets a page shows (D-145): a class with one click, a sector from the menu. */
import { CLASSES } from "../assets";
import { groupName, SECTORS } from "./sectors";

interface Props { value: string; onPick: (id: string) => void }
/** All, coins, stocks and funds, or metals, energy and currencies. */
export function ClassButtons({ value, onPick }: Props) {
  const of = SECTORS.find((s) => s.id === value)?.cls ?? value;
  return (
    <div className="timeframes" role="group" aria-label="Kind of market">
      {[{ id: "", name: "All" }, ...CLASSES].map((c) => (
        <button key={c.id} type="button" data-class={c.id || "ALL"} aria-pressed={of === c.id} title={c.name} onClick={() => onPick(c.id)}>{{ STOCKS: "Stocks", MACRO: "Metals, oil, FX" }[c.id] ?? c.name}</button>
      ))}
    </div>
  );
}
/** One sector; with a class chosen, only its sectors. */
export function SectorMenu({ value, onPick }: Props) {
  const cls = SECTORS.find((s) => s.id === value)?.cls ?? (CLASSES.some((c) => c.id === value) ? value : "");
  const groups = CLASSES.filter((c) => !cls || c.id === cls);
  return (
    <label>Sector
      <select value={value} aria-label="Sector" onChange={(e) => onPick(e.target.value)}>
        <option value={cls}>All{cls ? ` ${groupName(cls).toLowerCase()}` : ""}</option>
        {groups.map((c) => <optgroup key={c.id} label={c.name}>{SECTORS.filter((s) => s.cls === c.id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}
      </select>
    </label>
  );
}
