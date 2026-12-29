/** The empty start screen (W1, D-177): the user's background and words, and the buttons that open the first window. */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { showSky, Sky, type SkyId } from "../chart/sky";
import { loadMedia, loadStage, mediaKind, onMedia, saveMedia, saveStage, stageModel } from "../chart/stage";
import type { Look } from "../chart/look";
import { formatClock, type Zone } from "../format";
import { calm } from "../chart/glide";
import { palette, useThemeVersion } from "../theme";
import { LookBoxes, type LookStart } from "./LookBoxes";

function useMedia(wanted: boolean): { url: string; video: boolean } | null {
  const [media, setMedia] = useState<{ url: string; video: boolean } | null>(null);
  useEffect(() => {
    if (!wanted) { setMedia(null); return; }
    let url = "", gone = false;
    const load = () => loadMedia().then((file) => {
      if (gone) return;
      if (url) URL.revokeObjectURL(url);
      url = file ? URL.createObjectURL(file) : "";
      setMedia(file ? { url, video: file.type.startsWith("video/") } : null);
    }).catch(() => setMedia(null));
    void load();
    const off = onMedia(() => void load());
    return () => { gone = true; off(); if (url) URL.revokeObjectURL(url); };
  }, [wanted]);
  return media;
}

/** `children`: the buttons that open something; `zone` is for the clock. */
export function Stage({ id, zone, visible, children }: { id: string; zone: Zone; visible: boolean; children: ReactNode }) {
  const [look, setLook] = useState<Look>(loadStage);
  const [boxes, setBoxes] = useState<LookStart | null>(null);
  const [problem, setProblem] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const canvas = useRef<HTMLCanvasElement>(null), video = useRef<HTMLVideoElement>(null), file = useRef<HTMLInputElement>(null);
  const version = useThemeVersion();
  const v = (key: string) => stageModel.value(look, key);
  const sky = v("stage.sky") as SkyId, media = useMedia(v("stage.media") === "own" && visible);
  const change = (next: Look) => { setLook(next); saveStage(next); };
  // The other section's screen may have changed it.
  useEffect(() => { if (visible) setLook(loadStage()); }, [visible]);
  useEffect(() => (visible && sky !== "none" && canvas.current ? showSky(new Sky(canvas.current, sky, 5)) : undefined), [sky, visible, version]);
  useEffect(() => { if (video.current) video.current.playbackRate = v("stage.speed") as number; });
  useEffect(() => {
    if (!visible || !v("stage.clock")) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  });

  const upload = async (chosen: File | undefined) => {
    if (!chosen) return;
    if (!mediaKind(chosen)) { setProblem("Choose a PNG, JPEG, WebP, GIF, AVIF, MP4, WebM or Ogg file of at most 200 MB."); return; }
    try { await saveMedia(chosen); change({ ...look, ...stageModel.change(look, "stage.media", "own") }); setProblem(""); }
    catch { setProblem("This browser could not keep the file (no room, or a private window)."); }
  };
  const style = { opacity: (v("stage.strength") as number) / 100, objectFit: v("stage.fit") as "cover" | "contain", filter: `blur(${v("stage.blur") as number}px)` };
  const words = v("stage.textShow") ? (v("stage.text") as string) : "", line = v("stage.line") as string;

  return (
    <div className="stage" id={id} style={{ background: (v("stage.color") as string) || "#000000" }}
      onContextMenu={(e) => { e.preventDefault(); setBoxes({ section: null, x: e.clientX, y: e.clientY }); }}>
      {sky !== "none" && <canvas ref={canvas} className="stage-layer" aria-hidden="true" />}
      {media && (media.video
        ? <video ref={video} className="stage-layer" src={media.url} style={style} autoPlay={!calm()} loop muted playsInline aria-hidden="true" />
        : <img className="stage-layer" src={media.url} style={style} alt="" />)}
      <div className="stage-words" style={{ justifyContent: v("stage.down") as string, alignItems: v("stage.across") as string }}>
        {words && <b style={{ color: (v("stage.textColor") as string) || "#ffffff", opacity: (v("stage.textOpacity") as number) / 100, fontSize: `min(${v("stage.size") as number}px, 16vw)`, letterSpacing: `${(v("stage.spacing") as number) / 100}em`, fontWeight: v("stage.weight") as string }}>{words}</b>}
        {(line || v("stage.clock")) && <span style={{ color: (v("stage.lineColor") as string) || "#b8b6c2", fontSize: v("stage.lineSize") as number }}>{[line, v("stage.clock") ? formatClock(now / 1000, zone, true) : ""].filter(Boolean).join(" · ")}</span>}
      </div>
      <div className="stage-bar">
        {children}
        <span className="stage-sep" aria-hidden="true" />
        <button type="button" className="btn ghost" data-stage="look" onClick={(e) => setBoxes({ section: null, x: e.clientX, y: e.clientY })}>Background…</button>
        <button type="button" className="btn ghost" data-stage="upload" onClick={() => file.current?.click()}>Upload picture or video…</button>
        {media && <button type="button" className="btn ghost" data-stage="remove" onClick={() => { void saveMedia(null); change(stageModel.change(look, "stage.media", "none")); }}>Remove it</button>}
        <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/ogg" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {problem && <p className="stage-problem" role="alert">{problem}</p>}
      {boxes && visible && <LookBoxes model={stageModel} look={look} title="Start screen" start={boxes} name="" onClose={() => setBoxes(null)} onChange={change}
        themeColor={(key) => (key === "stage.color" ? "#000000" : key === "stage.textColor" ? "#ffffff" : palette.muted)} />}
    </div>
  );
}
