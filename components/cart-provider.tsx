"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { shop, type ShopProduct } from "@/lib/content";
import {
  CART_EVENT,
  MAX_CART_ITEMS,
  MAX_CART_QTY,
  readCart,
  writeCart,
  type CartItem,
} from "@/lib/cart";
import { Check } from "./icons";

export type CartLine = {
  product: ShopProduct;
  qty: number;
  total: number;
};

type CartContextValue = {
  items: CartItem[];
  lines: CartLine[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function clampQty(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(MAX_CART_QTY, Math.floor(value)));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const itemsRef = useRef<CartItem[]>([]);
  const noticeTimer = useRef<number | null>(null);

  const commit = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
    writeCart(next);
  }, []);

  useEffect(() => {
    const sync = () => {
      const validIds = new Set(shop.products.map((product) => product.id));
      const next = readCart().filter((item) => validIds.has(item.id));
      itemsRef.current = next;
      setItems(next);
    };

    sync();
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const add = useCallback(
    (id: string, qty = 1) => {
      const product = shop.products.find((item) => item.id === id);
      if (!product) return;

      const current = itemsRef.current;
      const existing = current.find((item) => item.id === id);
      const next = existing
        ? current.map((item) =>
            item.id === id ? { ...item, qty: Math.min(MAX_CART_QTY, item.qty + clampQty(qty)) } : item
          )
        : [...current, { id, qty: clampQty(qty) }].slice(0, MAX_CART_ITEMS);

      commit(next);
      setNotice("Товар добавлен в корзину");

      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
      noticeTimer.current = window.setTimeout(() => setNotice(""), 2600);
    },
    [commit]
  );

  const setQty = useCallback(
    (id: string, qty: number) => {
      const next =
        qty <= 0
          ? itemsRef.current.filter((item) => item.id !== id)
          : itemsRef.current.map((item) =>
              item.id === id ? { ...item, qty: clampQty(qty) } : item
            );
      commit(next);
    },
    [commit]
  );

  const remove = useCallback(
    (id: string) => {
      commit(itemsRef.current.filter((item) => item.id !== id));
    },
    [commit]
  );

  const clear = useCallback(() => {
    commit([]);
  }, [commit]);

  const openCart = useCallback(() => {
    setNotice("");
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(() => setIsOpen(false), []);

  const lines = useMemo<CartLine[]>(() => {
    const byId = new Map(shop.products.map((product) => [product.id, product]));

    return items.flatMap((item) => {
      const product = byId.get(item.id);
      if (!product) return [];
      return [{ product, qty: item.qty, total: product.price * item.qty }];
    });
  }, [items]);

  const count = useMemo(() => lines.reduce((sum, line) => sum + line.qty, 0), [lines]);
  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + line.total, 0), [lines]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      lines,
      count,
      subtotal,
      isOpen,
      openCart,
      closeCart,
      add,
      setQty,
      remove,
      clear,
    }),
    [items, lines, count, subtotal, isOpen, openCart, closeCart, add, setQty, remove, clear]
  );

  return (
    <CartContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-[135] flex max-w-[calc(100vw-32px)] items-center gap-3 rounded-2xl border border-white/15 bg-[#17181a] px-4 py-3 text-[13.5px] text-ink shadow-[0_20px_60px_rgba(0,0,0,0.55)] sm:bottom-6 sm:right-6"
            role="status"
            aria-live="polite"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-[#17130f]">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0">{notice}</span>
            <button
              type="button"
              onClick={openCart}
              className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-[12.5px] font-medium text-ink/80 transition-colors hover:border-white/35 hover:text-ink"
            >
              Корзина
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}
