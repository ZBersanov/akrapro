export type CartItem = {
  id: string;
  qty: number;
};

export const CART_KEY = "akrapro:cart";
export const CART_EVENT = "akrapro:cart-change";
/** Safety caps so corrupted localStorage cannot break the UI. */
export const MAX_CART_ITEMS = 40;
export const MAX_CART_QTY = 99;

function sanitize(list: unknown): CartItem[] {
  if (!Array.isArray(list)) return [];

  const seen = new Set<string>();
  const result: CartItem[] = [];

  for (const value of list) {
    if (!value || typeof value !== "object") continue;

    const id = String((value as { id?: unknown }).id ?? "")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .trim()
      .slice(0, 64);
    const qty = Math.floor(Number((value as { qty?: unknown }).qty ?? 0));

    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id) || !Number.isFinite(qty) || qty < 1) continue;
    if (seen.has(id)) continue;

    seen.add(id);
    result.push({ id, qty: Math.min(qty, MAX_CART_QTY) });
    if (result.length >= MAX_CART_ITEMS) break;
  }

  return result;
}

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw || raw.length > 20_000) return [];
    return sanitize(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  const next = sanitize(items);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable in private mode — the UI still works in-memory.
    }
    window.dispatchEvent(new CustomEvent(CART_EVENT));
  }
}

export function cartQuantity(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.qty, 0);
}
