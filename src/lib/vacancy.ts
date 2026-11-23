export type AppState = "upcoming" | "open" | "closed";

/** Are applications being accepted right now? Closed by hand, before the opening time and after the closing time all count. */
export function appState(v: { applicationsClosed: boolean; opensAt: Date | null; closesAt: Date | null }, now = new Date()): AppState {
  if (v.applicationsClosed) return "closed";
  if (v.opensAt && v.opensAt > now) return "upcoming";
  if (v.closesAt && v.closesAt <= now) return "closed";
  return "open";
}

export const QTYPES: [string, string][] = [
  ["TEXT", "Short answer"], ["TEXTAREA", "Long answer"], ["NUMBER", "Number"], ["YES_NO", "Yes / No"],
  ["SELECT", "Choose one (list)"], ["MULTI", "Choose several (tick boxes)"],
];
export const splitLines = (s: string) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
export const hasOptions = (t: string) => t === "SELECT" || t === "MULTI";
