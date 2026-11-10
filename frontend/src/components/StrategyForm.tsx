import type { ReactNode } from "react";

import type { StrategyInfo } from "../api";

export type ParamText = Record<string, string>;

export function defaultParamText(strategy: StrategyInfo): ParamText {
  return Object.fromEntries(strategy.parameters.map((p) => [p.name, String(p.default)]));
}

/** Convert the text boxes to numbers, with messages a person can act on. */
export function parseParams(strategy: StrategyInfo, text: ParamText): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of strategy.parameters) {
    const raw = (text[p.name] ?? "").trim();
    const value = Number(raw);
    if (raw === "" || !Number.isFinite(value)) throw new Error(`${p.name}: enter a number`);
    if (p.kind === "int" && !Number.isInteger(value)) throw new Error(`${p.name}: must be a whole number`);
    out[p.name] = value;
  }
  return out;
}

interface Props {
  strategies: StrategyInfo[];
  selected: StrategyInfo;
  onSelect: (name: string) => void;
  idPrefix: string;
  children?: ReactNode;
}

export function StrategyPicker({ strategies, selected, onSelect, idPrefix, children }: Props) {
  return (
    <div className="form-block">
      <label>
        Strategy
        <select id={`${idPrefix}-strategy`} value={selected.name} onChange={(e) => onSelect(e.target.value)}>
          {strategies.map((s) => (
            <option key={s.name} value={s.name}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <p className="muted small">{selected.description}</p>
      {children}
    </div>
  );
}
