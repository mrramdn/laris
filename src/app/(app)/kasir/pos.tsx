"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Check,
  CreditCard,
  LoaderCircle,
  Minus,
  NotebookPen,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Receipt } from "@/components/receipt";
import { CategoryIcon } from "@/components/category-icon";
import { RoastMeter } from "@/components/roast-meter";
import { cn } from "@/lib/cn";
import { formatLongDate, formatNumber, formatRupiah } from "@/lib/format";
import type { Category, RoastLevel } from "@/db/schema";
import type { Receipt as ReceiptData } from "@/lib/sales";
import { checkout } from "./actions";

export type PosProduct = {
  id: number;
  sku: string;
  name: string;
  categoryId: number;
  price: number;
  trackStock: boolean;
  stock: number;
  lowStockAt: number;
  description: string | null;
  origin: string | null;
  process: string | null;
  roastLevel: RoastLevel | null;
  tastingNotes: string | null;
  weightGram: number | null;
};

type CartLine = { productId: number; qty: number; note: string };
type OrderType = "dine_in" | "takeaway";
type Method = "tunai" | "qris" | "debit";

const STORAGE_KEY = "laris.cart.v1";

const METHODS: Array<{ id: Method; label: string; icon: typeof Banknote; hint: string }> = [
  { id: "tunai", label: "Tunai", icon: Banknote, hint: "Masukkan uang yang diterima." },
  { id: "qris", label: "QRIS", icon: QrCode, hint: "Minta pelanggan scan QRIS toko, lalu konfirmasi setelah pembayaran masuk." },
  { id: "debit", label: "Debit", icon: CreditCard, hint: "Proses di mesin EDC, lalu konfirmasi setelah transaksi disetujui." },
];

/** Pecahan yang masuk akal untuk dibayarkan: uang pas, lalu pembulatan ke atas berikutnya. */
function cashSuggestions(total: number): number[] {
  const out = new Set<number>([total]);
  for (const step of [5_000, 10_000, 20_000, 50_000, 100_000]) {
    const up = Math.ceil(total / step) * step;
    if (up > total) out.add(up);
  }
  return [...out].sort((a, b) => a - b).slice(0, 5);
}

export function Pos({ categories, products }: { categories: Category[]; products: PosProduct[] }) {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [customerName, setCustomerName] = useState("");
  const [discount, setDiscount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [restored, setRestored] = useState(false);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categoryOf = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  // Keranjang bertahan kalau halaman termuat ulang di tengah pesanan.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
      if (Array.isArray(saved?.cart)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage baru bisa dibaca setelah mount
        setCart(saved.cart.filter((l: CartLine) => Number.isInteger(l.productId) && l.qty > 0));
        setOrderType(saved.orderType === "takeaway" ? "takeaway" : "dine_in");
        setCustomerName(typeof saved.customerName === "string" ? saved.customerName : "");
        setDiscount(Number.isInteger(saved.discount) ? saved.discount : 0);
      }
    } catch {
      // Penyimpanan tidak tersedia atau isinya rusak: mulai dari keranjang kosong.
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, orderType, customerName, discount }));
    } catch {
      // Abaikan: keranjang tetap ada di memori.
    }
  }, [restored, cart, orderType, customerName, discount]);

  // "/" memindahkan fokus ke pencarian, seperti di kebanyakan aplikasi kasir.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Baris keranjang yang produknya masih dijual; produk yang dihapus admin hilang dengan sendirinya.
  const lines = useMemo(
    () => cart.flatMap((l) => (byId.has(l.productId) ? [{ ...l, product: byId.get(l.productId)! }] : [])),
    [cart, byId],
  );
  const qtyOf = useMemo(() => new Map(lines.map((l) => [l.productId, l.qty])), [lines]);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const appliedDiscount = Math.min(discount, subtotal);
  const total = subtotal - appliedDiscount;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== null && p.categoryId !== categoryId) return false;
      if (!q) return true;
      return [p.name, p.sku, p.origin, p.tastingNotes, p.process].some((v) => v?.toLowerCase().includes(q));
    });
  }, [products, categoryId, query]);

  const maxQty = (p: PosProduct) => (p.trackStock ? p.stock : 999);

  function add(p: PosProduct) {
    setCart((prev) => {
      const found = prev.find((l) => l.productId === p.id);
      if (!found) return maxQty(p) < 1 ? prev : [...prev, { productId: p.id, qty: 1, note: "" }];
      if (found.qty >= maxQty(p)) return prev;
      return prev.map((l) => (l.productId === p.id ? { ...l, qty: l.qty + 1 } : l));
    });
  }

  function setQty(productId: number, qty: number) {
    const p = byId.get(productId);
    if (!p) return;
    setCart((prev) =>
      qty < 1
        ? prev.filter((l) => l.productId !== productId)
        : prev.map((l) => (l.productId === productId ? { ...l, qty: Math.min(qty, maxQty(p)) } : l)),
    );
  }

  const setNote = (productId: number, note: string) =>
    setCart((prev) => prev.map((l) => (l.productId === productId ? { ...l, note } : l)));

  function clear() {
    setCart([]);
    setCustomerName("");
    setDiscount(0);
    setOrderType("dine_in");
  }

  const cartPanel = (
    <CartPanel
      lines={lines}
      orderType={orderType}
      onOrderType={setOrderType}
      customerName={customerName}
      onCustomerName={setCustomerName}
      discount={discount}
      onDiscount={setDiscount}
      subtotal={subtotal}
      appliedDiscount={appliedDiscount}
      total={total}
      maxQty={maxQty}
      onQty={setQty}
      onNote={setNote}
      onClear={clear}
      onPay={() => {
        setCartOpen(false);
        setPayOpen(true);
      }}
    />
  );

  return (
    <div className="lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="flex min-w-0 flex-col lg:h-dvh">
        <header className="px-4 pt-5 sm:px-8 lg:pt-7">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h1 className="text-2xl font-bold">Kasir</h1>
              <p className="mt-1 text-sm text-ink-3" suppressHydrationWarning>
                {formatLongDate(new Date())}
              </p>
            </div>
            <label className="relative block w-full sm:w-80">
              <span className="sr-only">Cari produk</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setQuery("");
                    e.currentTarget.blur();
                  }
                  // Satu hasil tersisa: Enter langsung menambahkannya, untuk pemindai barcode dan pencarian SKU.
                  if (e.key === "Enter" && visible.length === 1) {
                    add(visible[0]);
                    setQuery("");
                  }
                }}
                placeholder="Cari nama, SKU atau asal beans"
                className="h-11 w-full rounded-control border border-line-strong bg-surface pr-12 pl-10 text-sm shadow-card transition-[border-color,box-shadow] placeholder:text-ink-4 hover:border-ink-4 focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-line bg-canvas px-1.5 font-sans text-[11px] text-ink-3 sm:block">
                  /
                </kbd>
              )}
            </label>
          </div>

          <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-3 sm:-mx-8 sm:px-8" role="tablist" aria-label="Kategori">
            <CategoryChip active={categoryId === null} onClick={() => setCategoryId(null)} label="Semua" count={products.length} />
            {categories.map((c) => (
              <CategoryChip
                key={c.id}
                active={categoryId === c.id}
                onClick={() => setCategoryId(c.id)}
                label={c.name}
                count={products.filter((p) => p.categoryId === c.id).length}
              />
            ))}
          </div>
        </header>

        <div className="scroll-slim flex-1 px-4 pt-1 pb-28 sm:px-8 lg:overflow-y-auto lg:pb-8">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-sunken text-ink-3">
                <Search className="size-5" />
              </div>
              <p className="font-medium">Tidak ada produk yang cocok</p>
              <p className="mt-1 text-sm text-ink-3">Coba kata lain, atau pilih kategori Semua.</p>
            </div>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-3">
              {visible.map((p) => (
                <li key={p.id}>
                  <ProductTile
                    product={p}
                    category={categoryOf.get(p.categoryId)!}
                    inCart={qtyOf.get(p.id) ?? 0}
                    onAdd={() => add(p)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <aside className="hidden h-dvh flex-col border-l border-line bg-surface lg:flex">{cartPanel}</aside>

      {/* Layar sempit: ringkasan menempel di bawah, keranjang penuh dibuka sebagai lembar. */}
      {itemCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 p-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex h-14 w-full items-center justify-between rounded-card bg-accent px-4 text-white shadow-lift active:scale-[0.99]"
          >
            <span className="flex items-center gap-3">
              <span className="num flex size-8 items-center justify-center rounded-full bg-white text-sm font-bold text-accent-ink">{itemCount}</span>
              <span className="text-sm font-semibold">Lihat pesanan</span>
            </span>
            <span className="num text-base font-bold">{formatRupiah(total)}</span>
          </button>
        </div>
      ) : null}
      <Dialog open={cartOpen} onClose={() => setCartOpen(false)} title="Pesanan" className="lg:hidden [&>div]:flex [&>div]:max-h-[92dvh] [&>div]:flex-col [&>div]:p-0 [&>div>div:first-child]:px-5 [&>div>div:first-child]:pt-5">
        {cartPanel}
      </Dialog>

      <PaymentDialog
        open={payOpen}
        total={total}
        onClose={() => setPayOpen(false)}
        payload={{
          items: lines.map((l) => ({ productId: l.productId, qty: l.qty, note: l.note || undefined })),
          discount: appliedDiscount,
          customerName: customerName || undefined,
          orderType,
        }}
        onPaid={() => {
          clear();
          router.refresh();
        }}
      />
    </div>
  );
}

function CategoryChip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors",
        active ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 shadow-card hover:bg-sunken hover:text-ink",
      )}
    >
      {label}
      <span className={cn("num text-xs font-medium", active ? "text-white/80" : "text-ink-4")}>{count}</span>
    </button>
  );
}

function ProductTile({ product: p, category, inCart, onAdd }: { product: PosProduct; category: Category; inCart: number; onAdd: () => void }) {
  const out = p.trackStock && p.stock < 1;
  const full = p.trackStock && inCart >= p.stock;
  const low = p.trackStock && !out && p.stock <= p.lowStockAt;
  const detail = p.tastingNotes ?? p.description ?? (p.origin ? [p.origin, p.process].filter(Boolean).join(" · ") : null);

  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={out || full}
      aria-label={`Tambah ${p.name}, ${formatRupiah(p.price)}`}
      className={cn(
        "group relative flex h-full min-h-[172px] w-full flex-col rounded-card border bg-surface p-3.5 text-left shadow-card transition-[border-color,transform,box-shadow] duration-150",
        inCart > 0 ? "border-accent ring-2 ring-accent/20" : "border-line hover:border-line-strong hover:shadow-lift",
        out ? "opacity-55" : "active:scale-[0.98]",
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <CategoryIcon category={category} />
        {inCart > 0 ? (
          <span key={inCart} className="num flex h-7 min-w-7 animate-pop items-center justify-center rounded-full bg-accent px-2 text-[13px] font-bold text-white">
            {inCart}
          </span>
        ) : out ? (
          <span className="rounded-full bg-sunken px-2.5 py-1 text-[11px] font-semibold text-ink-3">Habis</span>
        ) : low ? (
          <span className="rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-semibold text-warn">Sisa {p.stock}</span>
        ) : null}
      </span>

      <span className="mt-3 line-clamp-2 text-[15px] leading-5 font-semibold">{p.name}</span>
      {detail ? <span className="mt-1 line-clamp-1 text-xs leading-4 text-ink-3">{detail}</span> : null}
      {p.roastLevel ? (
        <span className="mt-2 flex items-center gap-2 text-xs text-ink-3">
          <RoastMeter level={p.roastLevel} showLabel />
          {p.weightGram ? <span>· {p.weightGram} g</span> : null}
        </span>
      ) : null}

      <span className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="num text-[15px] font-bold">
          <span className="mr-0.5 text-xs font-medium text-ink-3">Rp</span>
          {formatNumber(p.price)}
        </span>
        <span className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-white group-disabled:bg-sunken group-disabled:text-ink-4">
          <Plus className="size-4" strokeWidth={2.4} />
        </span>
      </span>
    </button>
  );
}

type Line = CartLine & { product: PosProduct };

function CartPanel(props: {
  lines: Line[];
  orderType: OrderType;
  onOrderType: (t: OrderType) => void;
  customerName: string;
  onCustomerName: (v: string) => void;
  discount: number;
  onDiscount: (v: number) => void;
  subtotal: number;
  appliedDiscount: number;
  total: number;
  maxQty: (p: PosProduct) => number;
  onQty: (productId: number, qty: number) => void;
  onNote: (productId: number, note: string) => void;
  onClear: () => void;
  onPay: () => void;
}) {
  const { lines, total } = props;
  const [noteFor, setNoteFor] = useState<number | null>(null);
  const empty = lines.length === 0;

  return (
    <>
      <div className="px-5 pt-6 max-lg:pt-0">
        <div className="mb-4 hidden items-center justify-between lg:flex">
          <h2 className="text-lg font-bold">Pesanan</h2>
          {!empty ? (
            <button type="button" onClick={props.onClear} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] text-ink-3 hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-3.5" />
              Kosongkan
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-control bg-sunken p-1" role="radiogroup" aria-label="Jenis pesanan">
          {(["dine_in", "takeaway"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={props.orderType === t}
              onClick={() => props.onOrderType(t)}
              className={cn(
                "h-8 rounded-lg text-[13px] font-semibold transition-colors",
                props.orderType === t ? "bg-surface text-ink shadow-card" : "text-ink-3 hover:text-ink",
              )}
            >
              {t === "dine_in" ? "Dine in" : "Takeaway"}
            </button>
          ))}
        </div>
        <input
          value={props.customerName}
          onChange={(e) => props.onCustomerName(e.target.value)}
          maxLength={60}
          placeholder="Nama pelanggan (opsional)"
          aria-label="Nama pelanggan"
          className="mt-2 h-10 w-full rounded-control border border-transparent bg-sunken px-3 text-sm placeholder:text-ink-3 focus:border-accent focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="scroll-slim min-h-32 flex-1 overflow-y-auto px-5 py-3">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-sunken text-ink-3">
              <ShoppingBag className="size-5" />
            </div>
            <p className="font-medium">Belum ada pesanan</p>
            <p className="mt-1 max-w-52 text-sm text-ink-3">Ketuk produk di sebelah kiri untuk menambahkannya.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {lines.map((l) => {
              const noteOpen = noteFor === l.productId || l.note !== "";
              return (
                <li key={l.productId} className="animate-fade py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm leading-5 font-semibold">{l.product.name}</p>
                      <p className="num mt-0.5 text-xs text-ink-3">Rp {formatNumber(l.product.price)}</p>
                    </div>
                    <p className="num shrink-0 text-sm font-semibold">{formatNumber(l.product.price * l.qty)}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setNoteFor(noteOpen && !l.note ? null : l.productId)}
                      className={cn("flex items-center gap-1.5 text-xs", l.note ? "text-ink-2" : "text-ink-3 hover:text-ink")}
                    >
                      <NotebookPen className="size-3.5" />
                      Catatan
                    </button>
                    <div className="flex items-center rounded-full border border-line bg-canvas">
                      <button
                        type="button"
                        onClick={() => props.onQty(l.productId, l.qty - 1)}
                        aria-label={l.qty === 1 ? `Hapus ${l.product.name}` : `Kurangi ${l.product.name}`}
                        className="flex size-8 items-center justify-center rounded-full text-ink-2 hover:bg-sunken"
                      >
                        {l.qty === 1 ? <Trash2 className="size-3.5 text-danger" /> : <Minus className="size-3.5" />}
                      </button>
                      <span className="num w-7 text-center text-sm font-semibold" aria-live="polite">
                        {l.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => props.onQty(l.productId, l.qty + 1)}
                        disabled={l.qty >= props.maxQty(l.product)}
                        aria-label={`Tambah ${l.product.name}`}
                        className="flex size-8 items-center justify-center rounded-full text-ink-2 hover:bg-sunken disabled:opacity-30"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  {noteOpen ? (
                    <input
                      autoFocus={noteFor === l.productId && !l.note}
                      value={l.note}
                      onChange={(e) => props.onNote(l.productId, e.target.value)}
                      onBlur={() => setNoteFor(null)}
                      maxLength={120}
                      placeholder="Mis. es, less sugar, oat milk"
                      aria-label={`Catatan untuk ${l.product.name}`}
                      className="mt-2 h-9 w-full rounded-lg border border-transparent bg-sunken px-2.5 text-[13px] placeholder:text-ink-4 focus:border-accent focus:bg-surface focus:outline-none"
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-line px-5 pt-4 pb-5">
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-ink-3">Subtotal</dt>
            <dd className="num">{formatNumber(props.subtotal)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-ink-3">
              <label htmlFor="diskon">Diskon</label>
            </dt>
            <dd className="relative w-36">
              <span className="num pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs text-ink-3">Rp</span>
              <input
                id="diskon"
                inputMode="numeric"
                disabled={empty}
                value={props.discount ? formatNumber(props.discount) : ""}
                onChange={(e) => props.onDiscount(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 99_999_999))}
                placeholder="0"
                className="num h-8 w-full rounded-lg border border-transparent bg-sunken pr-2.5 pl-8 text-right text-sm placeholder:text-ink-4 focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-50"
              />
            </dd>
          </div>
          {props.discount > props.subtotal && !empty ? <p className="text-right text-xs text-warn">Diskon dibatasi sebesar subtotal.</p> : null}
        </dl>
        <div className="mt-3 flex items-end justify-between border-t border-dashed border-line-strong pt-3">
          <span className="text-sm font-semibold">Total</span>
          <span className="num text-[26px] leading-8 font-bold">
            <span className="mr-1 text-base font-medium text-ink-3">Rp</span>
            {formatNumber(total)}
          </span>
        </div>
        <Button variant="accent" size="lg" disabled={empty} onClick={props.onPay} className="mt-4 h-13 w-full justify-between! rounded-control px-5 text-base">
          Bayar
          <span className="num font-bold">{formatRupiah(total)}</span>
        </Button>
      </div>
    </>
  );
}

function PaymentDialog({
  open,
  total,
  payload,
  onClose,
  onPaid,
}: {
  open: boolean;
  total: number;
  payload: { items: Array<{ productId: number; qty: number; note?: string }>; discount: number; customerName?: string; orderType: OrderType };
  onClose: () => void;
  onPaid: () => void;
}) {
  const [method, setMethod] = useState<Method>("tunai");
  const [cash, setCash] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [pending, startTransition] = useTransition();

  const change = cash - total;
  const ready = method !== "tunai" || cash >= total;
  const current = METHODS.find((m) => m.id === method)!;

  function close() {
    if (pending) return;
    setCash(0);
    setError(null);
    setMethod("tunai");
    setReceipt(null);
    onClose();
  }

  function pay() {
    setError(null);
    startTransition(async () => {
      const result = await checkout({ ...payload, paymentMethod: method, paid: method === "tunai" ? cash : total });
      if (result.ok) {
        setReceipt(result.receipt);
        onPaid();
      } else {
        setError(result.error);
      }
    });
  }

  if (receipt) {
    return (
      <Dialog open={open} onClose={close} title="Pembayaran diterima" description={receipt.invoiceNo}>
        <div className="mb-4 flex items-center gap-3 rounded-card bg-ok-soft p-4">
          <span className="flex size-10 shrink-0 animate-pop items-center justify-center rounded-full bg-ok text-white">
            <Check className="size-5" strokeWidth={2.6} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-ok">{receipt.paymentMethod === "tunai" ? "Kembalian" : "Dibayar"}</p>
            <p className="num text-2xl leading-8 font-bold text-ink">
              {formatRupiah(receipt.paymentMethod === "tunai" ? receipt.changeDue : receipt.total)}
            </p>
          </div>
        </div>
        <Receipt data={receipt} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" size="lg" onClick={() => window.print()}>
            <Printer className="size-4" />
            Cetak struk
          </Button>
          <Button size="lg" onClick={close} autoFocus>
            Pesanan baru
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={close} title="Pembayaran">
      <div className="rounded-card bg-accent-soft p-5">
        <p className="text-[13px] font-medium text-accent-ink">Total tagihan</p>
        <p className="num mt-1 text-4xl leading-10 font-bold">
          <span className="mr-1.5 text-xl font-semibold text-ink-3">Rp</span>
          {formatNumber(total)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Metode pembayaran">
        {METHODS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={method === id}
            onClick={() => {
              setMethod(id);
              setError(null);
            }}
            className={cn(
              "flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-control border text-[13px] font-semibold transition-colors",
              method === id ? "border-accent bg-accent-soft text-accent-ink ring-2 ring-accent/15" : "border-line-strong text-ink-2 hover:bg-sunken",
            )}
          >
            <Icon className="size-5" strokeWidth={1.8} />
            {label}
          </button>
        ))}
      </div>

      {method === "tunai" ? (
        <div className="mt-4">
          <label htmlFor="uang-diterima" className="mb-1.5 block text-[13px] font-medium text-ink-2">
            Uang diterima
          </label>
          <div className="relative">
            <span className="num pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-3">Rp</span>
            <input
              id="uang-diterima"
              inputMode="numeric"
              autoFocus
              value={cash ? formatNumber(cash) : ""}
              onChange={(e) => setCash(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 999_999_999))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && ready && !pending) pay();
              }}
              placeholder="0"
              className="num h-14 w-full rounded-control border border-line-strong bg-surface pr-4 pl-12 text-right text-2xl font-bold placeholder:text-ink-4 focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {cashSuggestions(total).map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setCash(amount)}
                className={cn(
                  "num h-9 rounded-full border px-3 text-[13px] font-semibold transition-colors",
                  cash === amount ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong text-ink-2 hover:bg-sunken",
                )}
              >
                {amount === total ? "Uang pas" : formatNumber(amount)}
              </button>
            ))}
          </div>
          <div className={cn("mt-3 flex items-center justify-between rounded-control px-4 py-3", change >= 0 && cash > 0 ? "bg-ok-soft" : "bg-sunken")}>
            <span className="text-sm text-ink-2">{change < 0 && cash > 0 ? "Kurang" : "Kembalian"}</span>
            <span className={cn("num text-lg font-bold", change < 0 && cash > 0 && "text-danger")}>{formatRupiah(cash > 0 ? Math.abs(change) : 0)}</span>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-control bg-sunken px-4 py-3 text-sm leading-relaxed text-ink-2">{current.hint}</p>
      )}

      {error ? (
        <p role="alert" className="mt-3 rounded-control bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <Button variant="accent" size="lg" disabled={!ready || pending} onClick={pay} className="mt-4 h-13 w-full rounded-control text-base">
        {pending ? <LoaderCircle className="size-5 animate-spin" /> : <Check className="size-5" />}
        {pending ? "Menyimpan…" : method === "tunai" ? "Selesaikan pembayaran" : "Pembayaran sudah diterima"}
      </Button>
      <p className="mt-3 text-center text-xs leading-relaxed text-ink-3">
        Laris hanya mencatat pembayaran. Tidak ada payment gateway: uang, QRIS dan debit diterima di luar aplikasi.
      </p>
    </Dialog>
  );
}
