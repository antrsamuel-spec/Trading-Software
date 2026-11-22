/** Renders the lessons' Markdown subset as React elements (no HTML injection). */
import { Fragment, type ReactNode } from "react";

import { useAcademyNav } from "./guide";
import { LESSON_BY_ID } from "./lessons";
import { inline, mdBlocks } from "./parse";

function Inline({ text }: { text: string }) {
  const nav = useAcademyNav();
  return (
    <>
      {inline(text).map((tok, i): ReactNode => {
        switch (tok.t) {
          case "b": return <strong key={i}>{tok.v}</strong>;
          case "i": return <em key={i}>{tok.v}</em>;
          case "code": return <code key={i}>{tok.v}</code>;
          case "link": {
            const target = LESSON_BY_ID.get(tok.lesson);
            return (
              <button key={i} type="button" className="ac-link" onClick={() => nav.openLesson(tok.lesson)}>
                {tok.label ?? target?.title ?? tok.lesson}
              </button>
            );
          }
          default: return <Fragment key={i}>{tok.v}</Fragment>;
        }
      })}
    </>
  );
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className ?? "md"}>
      {mdBlocks(text).map((node, i) => {
        switch (node.t) {
          case "h": return <h4 key={i}><Inline text={node.text} /></h4>;
          case "ul": return <ul key={i}>{node.items.map((item, k) => <li key={k}><Inline text={item} /></li>)}</ul>;
          case "ol": return <ol key={i}>{node.items.map((item, k) => <li key={k}><Inline text={item} /></li>)}</ol>;
          case "quote": return <blockquote key={i}><Inline text={node.text} /></blockquote>;
          case "table":
            return (
              <div key={i} className="md-table">
                <table>
                  <thead><tr>{node.head.map((h, k) => <th key={k}><Inline text={h} /></th>)}</tr></thead>
                  <tbody>{node.rows.map((row, r) => <tr key={r}>{row.map((c, k) => <td key={k}><Inline text={c} /></td>)}</tr>)}</tbody>
                </table>
              </div>
            );
          default: return <p key={i}><Inline text={node.text} /></p>;
        }
      })}
    </div>
  );
}
