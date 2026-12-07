export const SELECTION_KEY = "akrapro:services";
export const SELECTION_EVENT = "akrapro:services-change";
/** Safety cap so a corrupted/localStorage value can't blow up the UI. */
export const MAX_SELECTION = 40;

function sanitize(list: unknown): string[] {
  if (!Array.isArray(list)) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of list) {
    if (typeof value !== "string") continue;
    const name = value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 160);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    result.push(name);
    if (result.length >= MAX_SELECTION) break;
  }

  return result;
}

export function readSelection(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SELECTION_KEY);
    if (!raw || raw.length > 20_000) return [];
    return sanitize(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeSelection(list: string[]) {
  const next = sanitize(list);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SELECTION_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable in private mode — the UI still works in-memory.
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SELECTION_EVENT));
  }
}
