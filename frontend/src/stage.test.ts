/** The empty start screens of Charts and Terminal (D-177). */
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadWorkspace, savedTiles, cleanWorkspace, defaultCell } from "./chart/layouts";
import { cleanStage, mediaKind, stageModel, STAGE_KEY } from "./chart/stage";

const defaults = Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "x", days: 5 }));
const stored = (value: string | null) => vi.stubGlobal("window", { localStorage: { getItem: () => value } });
afterEach(() => vi.unstubAllGlobals());

describe("the empty start screen", () => {
  it("is what a new installation opens, while a saved arrangement comes back as it was", () => {
    stored(null);
    expect(loadWorkspace(defaults).tiles).toEqual([]);
    stored(JSON.stringify(cleanWorkspace(null, defaults)));
    expect(loadWorkspace(defaults).tiles).toHaveLength(1);
    stored("{broken");
    expect(loadWorkspace(defaults).tiles).toEqual([]);
  });

  it("remembers that every window was closed", () => {
    expect(savedTiles({ layout: "custom", tiles: [] }, "1", 8)).toEqual({ layout: "custom", tiles: [] });
    expect(cleanWorkspace({ layout: "custom", tiles: [] }, defaults).tiles).toEqual([]);
    expect(savedTiles({ layout: "4" }, "1", 8).tiles).toHaveLength(4);
  });

  it("starts black with OBRIUM in white, and keeps only what was changed and fits", () => {
    const v = (key: string) => stageModel.value({}, key);
    expect([v("stage.text"), v("stage.textShow"), v("stage.media"), v("stage.sky")]).toEqual(["OBRIUM", true, "none", "none"]);
    expect(cleanStage({ "stage.size": 999, "stage.text": "Desk one", "stage.media": "nonsense", other: 1 })).toEqual({ "stage.size": 300, "stage.text": "Desk one" });
    expect(STAGE_KEY).toBe("stage.v1");
  });

  it("takes pictures and videos up to 200 MB, nothing else", () => {
    expect(mediaKind({ type: "video/mp4", size: 1000 })).toBe("video");
    expect(mediaKind({ type: "image/png", size: 1000 })).toBe("image");
    expect(mediaKind({ type: "text/html", size: 1000 })).toBeNull();
    expect(mediaKind({ type: "image/svg+xml", size: 1000 })).toBeNull();
    expect(mediaKind({ type: "video/mp4", size: 201 * 1024 * 1024 })).toBeNull();
  });
});

describe("the Terminal's empty screen", () => {
  const fresh = async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
    const store = await import("./terminal/store");
    store.resetTerminalStore();
    return store;
  };

  it("opens a new installation with no panel, and a command opens one", async () => {
    const t = await fresh();
    expect(t.terminal().tiles).toEqual([]);
    t.runIn(t.terminal().active, { symbol: "ETH", fn: null, arg: "" });
    expect(t.terminal().floats).toHaveLength(1);
  });

  it("allows closing the last panel, and stays empty", async () => {
    const t = await fresh();
    t.openWindow("HELP");
    expect(t.terminal().floats).toHaveLength(1);
    t.closePanel(t.terminal().floats[0]!.cell);
    expect([t.terminal().tiles, t.terminal().floats]).toEqual([[], []]);
    expect(t.cleanTerminal({ ...t.terminal() }).tiles).toEqual([]);
  });

  it("opens a panel for a lesson even when its page was the last one shown", async () => {
    const t = await fresh();
    const now = t.terminal().panels[t.terminal().active]!;
    const { FN } = await import("./terminal/functions");
    t.showAlone({ symbol: null, fn: FN(now.fn), arg: now.arg });
    expect(t.terminal().floats).toHaveLength(1);
  });
});
