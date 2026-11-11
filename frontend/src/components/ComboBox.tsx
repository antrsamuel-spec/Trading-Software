import { useEffect, useMemo, useRef, useState } from "react";

import { filterOptions, type ComboOption } from "../builder";

interface Props {
  id: string;
  options: ComboOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const MAX_SHOWN = 400;

/** Searchable drop-down grouped by category. Type to filter; arrows and Enter to pick; Escape to close. */
export function ComboBox({ id, options, value, onChange, placeholder = "Search indicators…" }: Props) {
  const selected = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const shown = useMemo(() => filterOptions(options, query).slice(0, MAX_SHOWN), [options, query]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (option: ComboOption | undefined) => {
    if (!option) return;
    onChange(option.value);
    setOpen(false);
    setQuery("");
  };

  let lastCategory = "";
  return (
    <div className="combo" ref={wrap}>
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        value={open ? query : selected?.label ?? ""}
        placeholder={open ? (selected?.label ?? placeholder) : placeholder}
        onFocus={() => { setOpen(true); setActive(0); }}
        onClick={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, shown.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); if (open) pick(shown[active]); }
          else if (e.key === "Escape") { setOpen(false); setQuery(""); }
        }}
        autoComplete="off"
        size={30}
      />
      {open && (
        <ul className="combo-list" id={`${id}-list`} role="listbox" ref={list}>
          {shown.length === 0 && <li className="muted combo-empty">No match</li>}
          {shown.map((o, i) => {
            const header = o.category !== lastCategory ? o.category : null;
            lastCategory = o.category;
            return (
              <li key={o.value} role="presentation">
                {header && <div className="combo-cat">{header}</div>}
                <div role="option" aria-selected={i === active} data-index={i} data-value={o.value}
                  className={`combo-opt${i === active ? " active" : ""}${o.value === value ? " current" : ""}`}
                  onMouseDown={(e) => { e.preventDefault(); pick(o); }} onMouseEnter={() => setActive(i)}>
                  {o.label}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
