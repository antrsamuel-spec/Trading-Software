/** The one gate every request passes in the empty build: fetch, XMLHttpRequest (the engine) and WebSocket (D-195). */
import { mayAsk } from "./connections";

export const NOT_CONNECTED = "This data source is not connected.";

interface Scope { fetch: typeof fetch; XMLHttpRequest?: typeof XMLHttpRequest; WebSocket?: typeof WebSocket }

/** `hosts` null: nothing is changed. `mine`: the user's own servers, read each time because they can be set later. */
export function guardNetwork(scope: Scope, base: string, hosts: readonly string[] | null, mine: () => string[] = () => []): void {
  if (!hosts) return;
  const refuse = (address: string) => !mayAsk(address, base, [...hosts, ...mine()]);
  const inner = scope.fetch.bind(scope);
  scope.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const address = input instanceof Request ? input.url : String(input);
    return refuse(address) ? Promise.reject(new TypeError(NOT_CONNECTED)) : inner(input, init);
  }) as typeof fetch;
  const xhr = scope.XMLHttpRequest;
  if (xhr) {
    const open = xhr.prototype.open as (...a: unknown[]) => void;
    xhr.prototype.open = function (this: XMLHttpRequest, ...a: unknown[]) {
      if (refuse(String(a[1]))) throw new Error(NOT_CONNECTED);
      return open.apply(this, a);
    } as XMLHttpRequest["open"];
  }
  const Socket = scope.WebSocket;
  if (Socket) {
    scope.WebSocket = class extends Socket {
      constructor(address: string | URL, protocols?: string | string[]) {
        if (refuse(String(address).replace(/^ws/, "http"))) throw new Error(NOT_CONNECTED);
        super(address, protocols);
      }
    };
  }
}
