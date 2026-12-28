/** Renders the lessons' Markdown subset as React elements (no HTML injection). */
import { createContext, Fragment, useContext, type ReactNode } from "react";

import { useAcademyNav } from "./guide";
import { LESSON_BY_ID } from "./lessons";
import { MathTex } from "./MathTex";
import { inline, mdBlocks } from "./parse";

/** A link inside a sentence. A real link and not a button, because a button cannot continue on the next line. */
const TextLink = ({ onOpen, children }: { onOpen: () => void; children: ReactNode }) => (
  <a href="#" className="ac-link" onClick={(e) => { e.preventDefault(); onOpen(); }}>{children}</a>
);

/** Where [[id]] links lead. Default: Academy lessons; the Legal tab points them at legal texts. */
export interface LinkTarget { open: (id: string) => void; label: (id: string) => string | undefined }
export const MarkdownLinks = createContext<LinkTarget | null>(null);

function Inline({ text }: { text: string }) {
  const nav = useAcademyNav();
  const links = useContext(MarkdownLinks);
  return (
    <>
      {inline(text).map((tok, i): ReactNode => {
        switch (tok.t) {
          case "b": return <strong key={i}>{tok.v}</strong>;
          case "i": return <em key={i}>{tok.v}</em>;
          case "code": return <code key={i}>{tok.v}</code>;
          case "math": return <MathTex key={i} tex={tok.v} />;
          case "link": {
            if (links) {
              return <TextLink key={i} onOpen={() => links.open(tok.lesson)}>{tok.label ?? links.label(tok.lesson) ?? tok.lesson}</TextLink>;
            }
            const target = LESSON_BY_ID.get(tok.lesson);
            return <TextLink key={i} onOpen={() => nav.openLesson(tok.lesson)}>{tok.label ?? target?.title ?? tok.lesson}</TextLink>;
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
          case "math": return <MathTex key={i} tex={node.tex} display />;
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
