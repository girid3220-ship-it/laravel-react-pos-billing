import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CreditCard,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

const DEMO_PRODUCTS: PosProduct[] = [
  { id: 1, sku: "POS-101", name: "Artisan Cold Brew Coffee", category: "Beverages", price_cents: 18000, gst_rate: 5, stock: 80 },
  { id: 2, sku: "POS-102", name: "Wireless Mechanical Keyboard", category: "Electronics", price_cents: 349900, gst_rate: 18, stock: 24 },
  { id: 3, sku: "POS-103", name: "Ergonomic Vertical Mouse", category: "Electronics", price_cents: 149900, gst_rate: 18, stock: 35 },
  { id: 4, sku: "POS-104", name: "Premium Leather Desk Pad", category: "Stationery", price_cents: 89900, gst_rate: 12, stock: 42 },
  { id: 5, sku: "POS-105", name: "Stainless Insulated Tumbler", category: "Lifestyle", price_cents: 64900, gst_rate: 12, stock: 55 },
  { id: 6, sku: "POS-106", name: "65W GaN Fast Charger", category: "Electronics", price_cents: 199900, gst_rate: 18, stock: 30 },
];

const DEMO_INITIAL_ORDERS: PosOrder[] = [
  {
    id: 100,
    receipt_number: `POS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-0100`,
    cashier_name: "Deepak Giri",
    customer_name: "Aarav Sharma",
    payment_method: "upi",
    subtotal_cents: 349900,
    discount_cents: 0,
    gst_cents: 62982,
    total_cents: 412882,
    sold_at: new Date().toISOString(),
    items: [
      {
        id: 1,
        sku: "POS-102",
        name: "Wireless Mechanical Keyboard",
        unit_price_cents: 349900,
        gst_rate: 18,
        quantity: 1,
        gst_cents: 62982,
        line_total_cents: 412882,
      },
    ],
  },
];

interface PosProduct {
  id: number; sku: string; name: string; category: string;
  price_cents: number; gst_rate: number; stock: number;
}
interface PosOrderItem {
  id: number; sku: string; name: string; unit_price_cents: number;
  gst_rate: number; quantity: number; gst_cents: number; line_total_cents: number;
}
interface PosOrder {
  id: number; receipt_number: string; cashier_name: string; customer_name: string;
  payment_method: string; subtotal_cents: number; discount_cents: number;
  gst_cents: number; total_cents: number; sold_at: string; items: PosOrderItem[];
}
interface DailySummary {
  orders_count: number; gross_sales_cents: number; gst_collected_cents: number; discounts_cents: number;
}

function inr(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

export default function App() {
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [todayOrders, setTodayOrders] = useState<PosOrder[]>([]);
  const [summary, setSummary] = useState<DailySummary>({ orders_count: 0, gross_sales_cents: 0, gst_collected_cents: 0, discounts_cents: 0 });
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<{ product: PosProduct; qty: number }[]>([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cash" | "card">("upi");
  const [customerName, setCustomerName] = useState("");
  const [activeReceipt, setActiveReceipt] = useState<PosOrder | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const loadCatalog = useCallback(async () => {
    if (DEMO_MODE) {
      setProducts((prev) => (prev.length > 0 ? prev : DEMO_PRODUCTS));
      setTodayOrders((prev) => (prev.length > 0 ? prev : DEMO_INITIAL_ORDERS));
      setSummary((prev) =>
        prev.orders_count > 0
          ? prev
          : {
              orders_count: 1,
              gross_sales_cents: 412882,
              gst_collected_cents: 62982,
              discounts_cents: 0,
            }
      );
      return;
    }
    const res = await fetch(`${API_BASE}/pos/catalog`);
    const json = await res.json();
    setProducts(json.products || []);
    setTodayOrders(json.today_orders || []);
    setSummary(json.daily_summary || { orders_count: 0, gross_sales_cents: 0, gst_collected_cents: 0, discounts_cents: 0 });
  }, []);

  useEffect(() => { loadCatalog(); }, [loadCatalog]);

  // Keyboard shortcut: "/" focuses SKU search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
  }, [products, query]);

  function addToRegister(product: PosProduct) {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) => c.product.id === product.id ? { ...c, qty: Math.min(product.stock, c.qty + 1) } : c);
      }
      return [...prev, { product, qty: 1 }];
    });
  }

  const calc = useMemo(() => {
    const subtotal = cart.reduce((s, c) => s + c.product.price_cents * c.qty, 0);
    const discount = Math.round(subtotal * (discountPct / 100));
    const ratio = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
    const gst = cart.reduce((s, c) => {
      const taxable = Math.round(c.product.price_cents * c.qty * ratio);
      return s + Math.round(taxable * (c.product.gst_rate / 100));
    }, 0);
    return { subtotal, discount, gst, total: Math.max(0, subtotal - discount) + gst };
  }, [cart, discountPct]);

  async function handleCheckout() {
    if (cart.length === 0) return;
    if (DEMO_MODE) {
      const orderItems: PosOrderItem[] = cart.map((c, idx) => {
        const ratio = calc.subtotal > 0 ? (calc.subtotal - calc.discount) / calc.subtotal : 1;
        const taxable = Math.round(c.product.price_cents * c.qty * ratio);
        const gstCents = Math.round(taxable * (c.product.gst_rate / 100));
        return {
          id: idx + 1,
          sku: c.product.sku,
          name: c.product.name,
          unit_price_cents: c.product.price_cents,
          gst_rate: c.product.gst_rate,
          quantity: c.qty,
          gst_cents: gstCents,
          line_total_cents: taxable + gstCents,
        };
      });
      const newOrder: PosOrder = {
        id: todayOrders.length + 101,
        receipt_number: `POS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${101 + todayOrders.length}`,
        cashier_name: "Deepak Giri (Demo)",
        customer_name: customerName || "Walk-in Customer",
        payment_method: paymentMethod,
        subtotal_cents: calc.subtotal,
        discount_cents: calc.discount,
        gst_cents: calc.gst,
        total_cents: calc.total,
        sold_at: new Date().toISOString(),
        items: orderItems,
      };
      setProducts((prev) =>
        prev.map((p) => {
          const matched = cart.find((c) => c.product.id === p.id);
          return matched ? { ...p, stock: Math.max(0, p.stock - matched.qty) } : p;
        })
      );
      setTodayOrders((prev) => [newOrder, ...prev]);
      setSummary((prev) => ({
        orders_count: prev.orders_count + 1,
        gross_sales_cents: prev.gross_sales_cents + calc.total,
        gst_collected_cents: prev.gst_collected_cents + calc.gst,
        discounts_cents: prev.discounts_cents + calc.discount,
      }));
      setCart([]);
      setDiscountPct(0);
      setCustomerName("");
      setActiveReceipt(newOrder);
      setToast(`Receipt ${newOrder.receipt_number} generated!`);
      setTimeout(() => setToast(null), 4000);
      return;
    }
    const res = await fetch(`${API_BASE}/pos/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        customer_name: customerName || "Walk-in Customer",
        payment_method: paymentMethod,
        discount_percent: discountPct,
        items: cart.map((c) => ({ product_id: c.product.id, quantity: c.qty })),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast(json.message || "Checkout failed");
      return;
    }
    setCart([]);
    setDiscountPct(0);
    setCustomerName("");
    setActiveReceipt(json.order);
    await loadCatalog();
    setToast(json.message);
    setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <header className="border-b border-white/10 bg-[#060911]/90 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400"><Receipt className="h-5 w-5" /></span>
            <div>
              <h1 className="text-sm font-extrabold text-white">QuickPOS — Retail &amp; GST Register</h1>
              <p className="text-[11px] font-mono text-slate-400">Press &quot;/&quot; to search SKU • Enter on 1st match adds item</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5"><span className="text-slate-400">Today Bills: </span><strong className="text-white">{summary.orders_count}</strong></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5"><span className="text-slate-400">Gross Sales: </span><strong className="text-emerald-400">{inr(summary.gross_sales_cents)}</strong></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5"><span className="text-slate-400">GST Collected: </span><strong className="text-cyan-400">{inr(summary.gst_collected_cents)}</strong></div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 print:hidden">
        {/* Left: Fast SKU Catalog */}
        <section className="space-y-4 lg:col-span-7">
          {toast && <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">{toast}</div>}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered.length > 0) {
                  e.preventDefault();
                  addToRegister(filtered[0]);
                  setQuery("");
                }
              }}
              placeholder="Scan barcode or type SKU / item name (e.g. POS-101)..."
              className="w-full rounded-2xl border border-white/15 bg-white/[0.03] py-3 pl-10 pr-4 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={p.stock < 1}
                onClick={() => addToRegister(p)}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-4 text-left transition hover:border-emerald-500/45 hover:bg-white/[0.05] disabled:opacity-40"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[11px] text-emerald-400">{p.sku}</span>
                  <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">GST {p.gst_rate}%</span>
                </div>
                <p className="mt-2 font-bold text-white">{p.name}</p>
                <div className="mt-3 flex w-full items-center justify-between text-xs">
                  <span className="font-mono text-base font-extrabold text-white">{inr(p.price_cents)}</span>
                  <span className="text-slate-400">{p.stock} in stock</span>
                </div>
              </button>
            ))}
          </div>

          {/* Recent Today Bills */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
            <h2 className="mb-3 text-sm font-bold text-white">Today&apos;s POS Bills</h2>
            <div className="space-y-2">
              {todayOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#060911] px-4 py-2.5 text-xs">
                  <div>
                    <span className="font-mono font-bold text-white">{o.receipt_number}</span>
                    <span className="ml-2 text-slate-400">• {o.customer_name} ({o.payment_method.toUpperCase()})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-emerald-400">{inr(o.total_cents)}</span>
                    <button type="button" onClick={() => setActiveReceipt(o)} className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10">Receipt</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: POS Cart Register */}
        <section className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-white"><ShoppingBag className="h-4 w-4 text-emerald-400" /> Current Bill</h2>
              {cart.length > 0 && <button type="button" onClick={() => setCart([])} className="text-xs text-red-400">Clear</button>}
            </div>

            <div className="my-4 max-h-72 space-y-2.5 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">Click any product card or scan SKU to start billing.</p>
              ) : (
                cart.map((c) => (
                  <div key={c.product.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060911] p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-white">{c.product.name}</p>
                      <p className="text-[11px] text-slate-400">{inr(c.product.price_cents)} + {c.product.gst_rate}% GST</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setCart((p) => p.map((x) => x.product.id === c.product.id ? { ...x, qty: x.qty - 1 } : x).filter((x) => x.qty > 0))} className="rounded bg-white/10 p-1"><Minus className="h-3 w-3" /></button>
                      <span className="w-5 text-center font-mono font-bold">{c.qty}</span>
                      <button type="button" onClick={() => setCart((p) => p.map((x) => x.product.id === c.product.id ? { ...x, qty: Math.min(c.product.stock, x.qty + 1) } : x))} className="rounded bg-white/10 p-1"><Plus className="h-3 w-3" /></button>
                      <button type="button" onClick={() => setCart((p) => p.filter((x) => x.product.id !== c.product.id))} className="ml-1 text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4 border-t border-white/10 pt-4">
            <div className="grid grid-cols-2 gap-3">
              <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name (optional)" className="rounded-xl border border-white/10 bg-[#060911] px-3 py-2 text-xs text-white" />
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#060911] px-3 py-2 text-xs">
                <span className="text-slate-400">Disc %:</span>
                <input type="number" min={0} max={50} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="w-full bg-transparent font-mono text-white focus:outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              {(["upi", "cash", "card"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setPaymentMethod(m)} className={`rounded-xl border py-2 font-bold uppercase ${paymentMethod === m ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : "border-white/10 bg-[#060911] text-slate-400"}`}>{m}</button>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{inr(calc.subtotal)}</span></div>
              {calc.discount > 0 && <div className="flex justify-between text-emerald-400"><span>Discount ({discountPct}%)</span><span>-{inr(calc.discount)}</span></div>}
              <div className="flex justify-between text-slate-400"><span>GST (CGST + SGST)</span><span>{inr(calc.gst)}</span></div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-extrabold text-white"><span>Grand Total</span><span className="text-emerald-400">{inr(calc.total)}</span></div>
            </div>

            <button type="button" disabled={cart.length === 0} onClick={handleCheckout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">
              <CreditCard className="h-4 w-4" /> Complete Bill &amp; Print GST Receipt
            </button>
          </div>
        </section>
      </main>

      {/* Printable GST Receipt Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 print:static print:bg-white print:p-0" onClick={() => setActiveReceipt(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white p-6 font-mono text-xs text-slate-900 shadow-2xl print:shadow-none">
            <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-3 print:hidden">
              <span className="font-bold">Thermal GST Receipt</span>
              <button type="button" onClick={() => setActiveReceipt(null)}><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-3 text-center">
              <p className="text-base font-extrabold">QUICKPOS RETAIL</p>
              <p className="text-[11px] text-slate-600">GSTIN: 09AABCU9603R1ZM</p>
              <p className="mt-1 text-[11px]">Bill: {activeReceipt.receipt_number}</p>
              <p className="text-[11px]">Customer: {activeReceipt.customer_name}</p>
            </div>
            <div className="my-4 space-y-2 border-y border-dashed border-slate-300 py-3">
              {activeReceipt.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <div>
                    <p className="font-bold">{it.name}</p>
                    <p className="text-[10px] text-slate-500">{it.quantity} × {inr(it.unit_price_cents)} (GST {it.gst_rate}%)</p>
                  </div>
                  <span className="font-bold">{inr(it.line_total_cents)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between"><span>Subtotal</span><span>{inr(activeReceipt.subtotal_cents)}</span></div>
              {activeReceipt.discount_cents > 0 && <div className="flex justify-between"><span>Discount</span><span>-{inr(activeReceipt.discount_cents)}</span></div>}
              <div className="flex justify-between"><span>Total GST</span><span>{inr(activeReceipt.gst_cents)}</span></div>
              <div className="flex justify-between border-t border-slate-300 pt-1 text-sm font-extrabold"><span>TOTAL ({activeReceipt.payment_method.toUpperCase()})</span><span>{inr(activeReceipt.total_cents)}</span></div>
            </div>
            <button type="button" onClick={() => window.print()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 font-sans text-xs font-bold text-white print:hidden">
              <Printer className="h-4 w-4" /> Print Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
