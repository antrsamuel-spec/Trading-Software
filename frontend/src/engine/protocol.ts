/** Messages between the page and the engine worker (D-092). */
export type EngineMessage =
  | { type: "start"; base: string; hosts: string[] | null }
  | { type: "connect"; id: number }
  /** Binance needs a rest: background work waits, and with `refuse` nothing is asked at all (F-117). */
  | { type: "rest"; seconds: number; refuse: boolean }
  | { type: "request"; id: number; method: string; url: string; body?: string; headers?: Record<string, string> };

export type EngineReply =
  | { type: "progress"; stage: string; detail: string }
  | { type: "ready"; version: string }
  | { type: "failed"; error: string }
  /** The engine asked a server; `refused` is the text of a refusal because of too many requests. */
  | { type: "asked"; url: string; refused?: string }
  | { type: "connected"; id: number; count: number; error?: string }
  | { type: "response"; id: number; status: number; headers: Record<string, string>; body: string };
