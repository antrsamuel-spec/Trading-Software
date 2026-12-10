/**
 * Formulas in lessons (D-110), drawn by KaTeX. KaTeX and its fonts are bundled with the app (no outside
 * request) and loaded only when a page first shows a formula; until then the TeX source is shown.
 */
import { useEffect, useState } from "react";

type Katex = { renderToString: (tex: string, options: object) => string };

let loaded: Katex | null = null;
let loading: Promise<Katex> | null = null;

function loadKatex(): Promise<Katex> {
  loading ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(([m]) => {
    loaded = ((m as { default?: Katex }).default ?? m) as Katex;
    return loaded;
  });
  return loading;
}

export function MathTex({ tex, display = false }: { tex: string; display?: boolean }) {
  const [katex, setKatex] = useState<Katex | null>(loaded);
  useEffect(() => {
    if (!katex) void loadKatex().then(setKatex);
  }, [katex]);
  if (!katex) return display ? <div className="math display muted">{tex}</div> : <code className="math">{tex}</code>;
  // KaTeX output from our own lesson text: trust is off, so it cannot contain links or scripts.
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false, trust: false, strict: "ignore", output: "htmlAndMathml" });
  return display
    ? <div className="math display" dangerouslySetInnerHTML={{ __html: html }} />
    : <span className="math" dangerouslySetInnerHTML={{ __html: html }} />;
}
