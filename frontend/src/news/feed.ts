/**
 * Newsroom headlines as they are posted (D-101): the newsrooms' own public accounts on the Bluesky network, read by the
 * visitor's browser. A WebSocket pushes new posts; a REST call checks one newsroom every 10 s, so a stream that went
 * quiet is noticed and a missed post is still found.
 */
import { beat, expectFeed, quit } from "../live/health";
import type { FeedDeps } from "../live/feed";
import { classify, sameStory, type NewsItem } from "./classify";

/** Accounts by permanent id. Each handle is the newsroom's or authority's own internet domain (checked 2026-12-02 and 2026-12-25). */
export const SOURCES: { did: string; name: string; /** A central bank or authority speaking for itself (D-144). */ official?: boolean }[] = [
  { did: "did:plc:jbvnehrrdqoulco4rf5gxg5r", name: "Reuters" },
  { did: "did:plc:uewxgchsjy4kmtu7dcxa77us", name: "Bloomberg" },
  { did: "did:plc:a67zdrt4nl2tv2qojpngogbq", name: "Associated Press" },
  { did: "did:plc:m7ks2xhfuku7errrtfjux2lg", name: "CNBC" },
  { did: "did:plc:i3fhjvvkbmirhyu4aeihhrnv", name: "Wall Street Journal" },
  { did: "did:plc:5u54z2qgkq43dh2nzwzdbbhb", name: "Financial Times" },
  { did: "did:plc:eclio37ymobqex2ncko63h4r", name: "New York Times" },
  { did: "did:plc:wmho6q2uiyktkam3jsvrms3s", name: "NBC News" },
  { did: "did:plc:dzezcmpb3fhcpns4n4xm4ur5", name: "CNN" },
  { did: "did:plc:f6avy7jkujdhusski5n64joj", name: "Axios" },
  { did: "did:plc:yf6hctt2ug3qyfty4in64yob", name: "Politico" },
  { did: "did:plc:azsiq6a5plbpa7ekw7pdrnum", name: "Business Insider" },
  { did: "did:plc:mkvth2qwl7mohbagow7macxl", name: "MarketWatch" },
  { did: "did:plc:d3vmaxc5ytftnf4gwdwptupg", name: "Federal Reserve", official: true },
  { did: "did:plc:xh3dnes3hzkeq5i5m5issbrm", name: "New York Fed", official: true },
  { did: "did:plc:vi4avkjbr6ja6eyuhhaj5cx5", name: "European Central Bank", official: true },
  { did: "did:plc:diwjqgxisi76nsnltcxmh4lj", name: "Bundesbank", official: true },
  { did: "did:plc:oxo226vi7t2btjokm2buusoy", name: "European Commission", official: true },
  { did: "did:plc:ppavi77mhpt7smqco4zeswop", name: "International Energy Agency", official: true },
  { did: "did:plc:iqoyar2mdkpg6mskhmri3nr6", name: "Decrypt" },
];
export const OFFICIAL: ReadonlySet<string> = new Set(SOURCES.filter((s) => s.official).map((s) => s.name));
const NAMES = new Map(SOURCES.map((s) => [s.did, s.name]));
export const STREAM_URLS = ["us-east", "us-west"].map((r) =>
  `wss://jetstream.${r}.bsky.network/xrpc/network.bsky.jetstream.subscribeEvents?kinds=commit&collections=app.bsky.feed.post&${SOURCES.map((s) => `dids=${s.did}`).join("&")}`);
export const AUTHOR_URL = (did: string, limit = 15, cursor?: string) =>
  `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${did}&limit=${limit}&filter=posts_no_replies${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;

/** Older than this when it arrives: listed, but no alert. */
export const FRESH_MS = 5 * 60_000;
const CONFIRM_MS = 15 * 60_000;
const REPEAT_MS = 2 * 3_600_000;
const POLL_MS = 10_000;
const MAX_ITEMS = 300;
/** After looking further back. */
const MOST_ITEMS = 5000, PAGE = 100;
/** The check found a post this old that the stream had not brought: the stream is not working. */
const MISSED_MS = 30_000;

interface External { uri?: string; title?: string; description?: string }
export interface PostRecord { text?: string; reply?: unknown; embed?: { external?: External; media?: { external?: External } } }

/** Only web links are ever opened. */
export const safeUrl = (u: string | undefined): string | null => {
  try { const x = new URL(u ?? ""); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch { return null; }
};
const clean = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const withoutLinks = (s: string) => clean(s.replace(/(^|\s)(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*/gi, " "));

export function toItem(did: string, rkey: string, r: PostRecord, time: number): NewsItem | null {
  const source = NAMES.get(did);
  if (!source || r.reply) return null;
  const ext = r.embed?.external ?? r.embed?.media?.external;
  const text = withoutLinks(r.text ?? "");
  const title = clean(ext?.title) || text;
  if (!title) return null;
  const description = clean(ext?.description);
  const summary = [text === title ? "" : text, description && !title.includes(description) && !text.includes(description) ? description : ""].filter(Boolean).join(" ");
  return {
    id: `${did}/${rkey}`, source, time, title, summary: summary.slice(0, 600),
    url: safeUrl(ext?.uri) ?? `https://bsky.app/profile/${did}/post/${rkey}`, ...classify(clean(ext?.title), text),
  };
}

interface WirePost { reason?: unknown; post?: { uri?: string; indexedAt?: string; record?: PostRecord } }
/** A newsroom's own post; null for something it passed on. */
function readPost({ reason, post }: WirePost): { rkey: string; time: number; record: PostRecord } | null {
  const rkey = post?.uri?.split("/").pop(), time = Date.parse(post?.indexedAt ?? "");
  return reason || !post?.record || !rkey || !Number.isFinite(time) ? null : { rkey, time, record: post.record };
}

export class NewsFeed {
  /** Newest first. */
  items: NewsItem[] = [];
  state: "connecting" | "live" | "reconnecting" | "stopped" = "stopped";
  /** Last successful check of a newsroom (local ms), and what went wrong if the last one failed. */
  checked = 0;
  error: string | null = null;
  private seen = new Set<string>();
  private loaded = new Set<string>();
  private room = MAX_ITEMS;
  /** Where the next older page of each newsroom begins; null: there is none. */
  private older = new Map<string, string | null>();
  /** Older headlines are loading. */
  digging = false;
  private alerted: { title: string; time: number }[] = [];
  private listeners = new Set<() => void>();
  private alertListeners = new Set<(i: NewsItem) => void>();
  private freshListeners = new Set<(i: NewsItem) => void>();
  private ws: WebSocket | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private gen = 0;
  private turn = 0;
  private liveSince = 0;

  constructor(private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: globalThis.fetch.bind(globalThis), now: () => Date.now() }) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    if (this.state === "stopped") this.start();
    return () => { this.listeners.delete(fn); if (!this.listeners.size) this.stop(); };
  }

  onAlert(fn: (i: NewsItem) => void): () => void {
    this.alertListeners.add(fn);
    return () => { this.alertListeners.delete(fn); };
  }

  /** Every new headline as it is published, whatever its importance. */
  onFresh(fn: (i: NewsItem) => void): () => void {
    this.freshListeners.add(fn);
    return () => { this.freshListeners.delete(fn); };
  }

  /** Loads the next 100 older posts of every newsroom (or of those named). A newsroom that fails is asked again next time. */
  async digOlder(): Promise<void> {
    if (this.digging) return;
    this.digging = true;
    this.room = MOST_ITEMS;
    this.emit();
    await Promise.all(SOURCES.map(async ({ did }) => {
      const at = this.older.get(did);
      if (at === null) return;
      try {
        const res = await this.d.fetch(AUTHOR_URL(did, PAGE, at));
        if (!res.ok) throw new Error(`answer ${res.status}`);
        const body = (await res.json()) as { cursor?: string; feed?: WirePost[] };
        for (const f of body.feed ?? []) { const p = readPost(f); if (p) this.add(`${did}/${p.rkey}`, toItem(did, p.rkey, p.record, p.time), false); }
        this.older.set(did, body.cursor ?? null);
      } catch (e) { this.error = e instanceof Error ? e.message : String(e); }
    }));
    this.digging = false;
    this.emit();
  }
  /** Nothing older is left to load. */
  get dugOut(): boolean { return SOURCES.every((s) => this.older.get(s.did) === null); }

  /** Connection open, and a newsroom checked within the last minute. */
  live(): boolean { return this.state === "live" && this.d.now() - this.checked < 60_000; }

  private start(): void {
    this.connect();
    for (const s of SOURCES) void this.poll(s.did);
    this.timer = setInterval(() => void this.poll(SOURCES[this.turn++ % SOURCES.length]!.did), POLL_MS);
  }

  private stop(): void {
    this.gen += 1;
    if (this.timer) clearInterval(this.timer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.timer = this.retryTimer = null;
    this.close();
    quit("news");
    this.state = "stopped";
  }

  private connect(): void {
    const gen = ++this.gen;
    this.close();
    this.state = "connecting";
    expectFeed("news", "news", "Headlines (Bluesky)", () => this.connect(), this.d.now());
    let ws: WebSocket;
    // A failure switches to the other server.
    try { ws = new this.d.WebSocket(STREAM_URLS[this.retries % STREAM_URLS.length]!, "xrpc.v1.json"); } catch { this.retry(); return; }
    this.ws = ws;
    ws.onopen = () => { if (gen === this.gen) { this.state = "live"; this.liveSince = this.d.now(); this.emit(); } };
    ws.onmessage = (m) => { if (gen === this.gen) { this.retries = 0; beat("news", this.d.now()); this.onMessage(String(m.data)); } };
    ws.onclose = () => { if (gen === this.gen) this.retry(); };
  }

  private retry(): void {
    if (this.retryTimer || this.state === "stopped") return;
    this.close();
    this.state = "reconnecting";
    this.emit();
    this.retryTimer = setTimeout(() => { this.retryTimer = null; this.connect(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }

  private close(): void {
    if (!this.ws) return;
    this.ws.onopen = null; this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }

  onMessage(raw: string): void {
    let m: { payload?: { did?: string; operation?: string; collection?: string; rkey?: string; record?: PostRecord } };
    try { m = JSON.parse(raw) as typeof m; } catch { return; }
    const p = m.payload;
    if (!p?.did || !p.rkey || p.collection !== "app.bsky.feed.post") return;
    const id = `${p.did}/${p.rkey}`;
    if (p.operation === "delete") { this.items = this.items.filter((i) => i.id !== id); this.emit(); return; }
    if (p.operation === "create" && p.record) this.add(id, toItem(p.did, p.rkey, p.record, this.d.now()));
  }

  private async poll(did: string): Promise<void> {
    try {
      const res = await this.d.fetch(AUTHOR_URL(did));
      if (!res.ok) throw new Error(`answer ${res.status}`);
      const body = (await res.json()) as { feed?: WirePost[] };
      if (this.state === "stopped") return;
      const now = this.d.now();
      let missed = false;
      for (const f of body.feed ?? []) {
        const p = readPost(f);
        if (!p) continue;
        const { rkey, time, record } = p, id = `${did}/${rkey}`;
        if (this.loaded.has(did) && this.state === "live" && !this.seen.has(id) && time > this.liveSince && now - time > MISSED_MS) missed = true;
        this.add(id, toItem(did, rkey, record, time));
      }
      this.loaded.add(did);
      this.checked = now;
      // An answer means the source can be reached: a quiet quarter of an hour is not a stopped feed (D-183).
      beat("news", now);
      this.error = null;
      if (missed) this.retry();
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    }
    this.emit();
  }

  private add(id: string, item: NewsItem | null, tell = true): void {
    if (this.seen.has(id)) return;
    this.seen.add(id);
    if (!item) return;
    const now = this.d.now();
    // Two newsrooms reporting the same event at about the same time count as major even without a "breaking" label.
    if (item.level === 1 && item.event) {
      const other = this.items.find((i) => i.source !== item.source && i.event && Math.abs(i.time - item.time) < CONFIRM_MS && sameStory(i.title, item.title));
      if (other) { item.level = 2; item.reason = `${other.source} reported it too`; }
    }
    this.items.push(item);
    this.items.sort((a, b) => b.time - a.time);
    if (this.items.length > this.room) this.items.length = this.room;
    if (now - item.time < FRESH_MS) for (const fn of this.freshListeners) fn(item);
    if (item.level === 2 && now - item.time < FRESH_MS) {
      this.alerted = this.alerted.filter((a) => now - a.time < REPEAT_MS);
      if (!this.alerted.some((a) => sameStory(a.title, item.title))) {
        this.alerted.push({ title: item.title, time: now });
        for (const fn of this.alertListeners) fn(item);
      }
    }
    if (tell) this.emit();
  }

  private emit(): void { for (const fn of this.listeners) fn(); }
}

let shared: NewsFeed | null = null;
export const newsFeed = (): NewsFeed => (shared ??= new NewsFeed());
