/** Where the user's own recorder answers (OBRIUM item 4). The token stays in this browser and never goes into a backup. */
export const RECORDER_KEY = "recorder.v1";
export interface RecorderAccess { url: string; token: string }
const DEFAULT: RecorderAccess = { url: "http://127.0.0.1:8787", token: "" };

export function loadRecorder(): RecorderAccess {
  try {
    const r = JSON.parse(localStorage.getItem(RECORDER_KEY) ?? "null") as Partial<RecorderAccess> | null;
    return { url: typeof r?.url === "string" ? r.url : DEFAULT.url, token: typeof r?.token === "string" ? r.token : "" };
  } catch {
    return { ...DEFAULT };
  }
}
export function saveRecorder(access: RecorderAccess): void {
  try { localStorage.setItem(RECORDER_KEY, JSON.stringify(access)); } catch { /* until the page closes */ }
}
