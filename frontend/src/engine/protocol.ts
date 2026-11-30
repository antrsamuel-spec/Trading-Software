/** Messages between the page and the engine worker (D-092). */
export type EngineMessage =
  | { type: "start"; base: string }
  | { type: "connect"; id: number }
  | { type: "request"; id: number; method: string; url: string; body?: string; headers?: Record<string, string> };

export type EngineReply =
  | { type: "progress"; stage: string; detail: string }
  | { type: "ready"; version: string }
  | { type: "failed"; error: string }
  | { type: "connected"; id: number; count: number; error?: string }
  | { type: "response"; id: number; status: number; headers: Record<string, string>; body: string };
