/** The box beside a slider (D-193): what is typed here may go past the slider's end. While it is being typed, the box
 * keeps it as typed, so that "200" is not cut short at "2"; leaving the box brings it inside what can be drawn. */
import { useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "min" | "max" | "step" | "type"> & {
  value: number; min: number; max: number; step?: number | undefined; onChange: (value: number) => void;
};

export function NumberBox({ value, min, max, step, onChange, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return <input {...rest} type="number" min={min} max={max} step={step ?? 1} value={draft ?? value}
    onChange={(e) => {
      const text = e.target.value, v = Number(text);
      setDraft(text);
      // Typing passes through small numbers on the way, so one below the range waits; one above it counts as the largest.
      if (text !== "" && v >= min) onChange(Math.min(max, v));
    }}
    onBlur={() => {
      if (draft !== null && draft !== "" && Number.isFinite(Number(draft))) onChange(Math.min(max, Math.max(min, Number(draft))));
      setDraft(null);
    }}
    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}
