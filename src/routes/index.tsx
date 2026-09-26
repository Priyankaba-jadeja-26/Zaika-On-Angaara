import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  CATEGORIES,
  store,
  rupees,
  spiceLabel,
  type MenuItem,
  type Order,
} from "@/lib/demo-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Zaika on Angara — Desi Tadka, Videshi Twist" },
      {
        name: "description",
        content:
          "Browse the Zaika on Angara menu and order desi favourites with a delicious videshi twist.",
      },
      { property: "og:title", content: "Zaika on Angara — Desi Tadka, Videshi Twist" },
      {
        property: "og:description",
        content: "Browse the menu, add to cart and order in seconds at Zaika on Angara.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CustomerApp,
});

type CartLine = { qty: number; notes: string };
type View = "menu" | "cart" | "checkout" | "success";

function CustomerApp() {
  const { menu } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [view, setView] = useState<View>("menu");
  const [detail, setDetail] = useState<MenuItem | null>(null);
  const [name, setName] = useState("");
  const [payment, setPayment] = useState<"Cash" | "UPI">("Cash");
  const [placed, setPlaced] = useState<Order | null>(null);
  const [activeCat, setActiveCat] = useState("All");

  const available = menu.filter((m) => m.available);
  const categories = useMemo(
    () => ["All", ...CATEGORIES.filter((c) => available.some((m) => m.category === c))],
    [available],
  );
  const shown = activeCat === "All" ? available : available.filter((m) => m.category === activeCat);

  const lines = Object.entries(cart)
    .map(([id, line]) => ({ item: menu.find((m) => m.id === id), ...line }))
    .filter((l): l is { item: MenuItem; qty: number; notes: string } => Boolean(l.item));
  const total = lines.reduce((sum, l) => sum + l.item.price * l.qty, 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);

  const setQty = (id: string, delta: number) =>
    setCart((prev) => {
      const current = prev[id]?.qty ?? 0;
      const qty = current + delta;
      if (qty <= 0) {
        const { [id]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: { qty, notes: prev[id]?.notes ?? "" } };
    });

  const remove = (id: string) =>
    setCart((prev) => {
      const { [id]: _removed, ...rest } = prev;
      return rest;
    });

  const setNotes = (id: string, notes: string) =>
    setCart((prev) => ({ ...prev, [id]: { qty: prev[id]?.qty ?? 1, notes } }));

  const placeOrder = () => {
    const order = store.placeOrder({
      customerName: name.trim(),
      payment,
      lines: lines.map((l) => ({
        name: l.item.name,
        price: l.item.price,
        qty: l.qty,
        notes: l.notes.trim() || undefined,
      })),
      total,
    });
    setPlaced(order);
    setCart({});
    setName("");
    setView("success");
  };

  if (view === "success" && placed) {
    return <SuccessScreen order={placed} onDone={() => setView("menu")} />;
  }

  return (
    <div className="min-h-screen pb-28">
      <header className="floral-header border-b border-border px-5 py-7 text-center">
        <div className="mx-auto flex max-w-sm items-center justify-center gap-3 text-primary" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          <span className="text-lg">✿</span>
          <span className="text-xl">♨</span>
          <span className="text-lg">✿</span>
          <span className="h-px flex-1 bg-border" />
        </div>
        <h1 className="mt-1 text-5xl leading-[0.88] text-primary">ZAIKA ON ANGARA</h1>
        <div className="ornament-line mx-auto mt-3 max-w-xs text-secondary">
          <span className="h-px flex-1 bg-border" />
          <p className="text-sm font-bold">Desi Tadka – Videshi Twist</p>
          <span className="h-px flex-1 bg-border" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Freshly prepared · Stall No. 7</p>
      </header>

      {view === "menu" && (
        <>
          <div className="no-scrollbar sticky top-0 z-20 flex gap-2 overflow-x-auto border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCat(cat)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  activeCat === cat
                    ? "ember-gradient border-transparent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-4 p-4">
            {shown.map((item) => (
              <article
                key={item.id}
                className="paper-card overflow-hidden rounded-lg border border-border bg-card"
              >
                <button onClick={() => setDetail(item)} className="block w-full text-left">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    width={944}
                    height={704}
                     className="h-40 w-full bg-elevated object-contain p-2"
                  />
                </button>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg leading-tight">{item.name}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                    </div>
                    <span className="shrink-0 font-bold text-primary">{rupees(item.price)}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <button
                      onClick={() => setDetail(item)}
                      className="text-xs font-medium tracking-wide text-muted-foreground underline underline-offset-4"
                    >
                       Details{item.calories > 0 ? ` · ${spiceLabel(item.spice)}` : ""}
                    </button>
                    {cart[item.id] ? (
                      <Stepper
                        qty={cart[item.id]?.qty ?? 0}
                        onDec={() => setQty(item.id, -1)}
                        onInc={() => setQty(item.id, 1)}
                      />
                    ) : (
                      <button
                        onClick={() => setQty(item.id, 1)}
                        className="ember-gradient ember-shadow rounded-full px-5 py-2 text-sm font-bold text-accent-foreground"
                      >
                        Add to Cart
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
            {shown.length === 0 && (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Nothing in this category right now.
              </p>
            )}
          </div>
        </>
      )}

      {view === "cart" && (
        <div className="space-y-4 p-4">
          <SectionTitle title="Your Cart" onBack={() => setView("menu")} />
          {lines.length === 0 && (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Your cart is empty. Add something fiery!
            </p>
          )}
          {lines.map((l) => (
            <div key={l.item.id} className="paper-card rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base">{l.item.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {rupees(l.item.price)} × {l.qty} = {rupees(l.item.price * l.qty)}
                  </p>
                </div>
                <Stepper
                  qty={l.qty}
                  onDec={() => setQty(l.item.id, -1)}
                  onInc={() => setQty(l.item.id, 1)}
                />
              </div>
              <input
                value={l.notes}
                onChange={(e) => setNotes(l.item.id, e.target.value)}
                placeholder="Special instructions (e.g. extra spicy, no onion)"
                className="mt-3 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
              />
              <button
                onClick={() => remove(l.item.id)}
                className="mt-3 text-xs font-medium text-destructive"
              >
                Remove item
              </button>
            </div>
          ))}
          {lines.length > 0 && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-elevated px-4 py-3">
              <span className="text-sm text-muted-foreground">Total ({count} items)</span>
              <span className="text-xl font-bold text-primary">{rupees(total)}</span>
            </div>
          )}
        </div>
      )}

      {view === "checkout" && (
        <div className="space-y-5 p-4">
          <SectionTitle title="Checkout" onBack={() => setView("cart")} />
          <div className="paper-card rounded-lg border border-border bg-card p-4">
            <label className="text-sm font-medium" htmlFor="cust-name">
              Your name
            </label>
            <input
              id="cust-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priyanka"
              className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-primary"
            />
          </div>
          <div className="paper-card rounded-lg border border-border bg-card p-4">
            <p className="text-sm font-medium">Payment</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(["Cash", "UPI"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPayment(p)}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
                    payment === p
                      ? "ember-gradient border-transparent text-accent-foreground"
                      : "border-border bg-elevated text-muted-foreground"
                  }`}
                >
                  {p === "Cash" ? "Cash at stall" : "UPI on delivery"}
                </button>
              ))}
            </div>
          </div>
          <div className="paper-card rounded-lg border border-border bg-card p-4 text-sm">
            {lines.map((l) => (
              <div key={l.item.id} className="flex justify-between py-1 text-muted-foreground">
                <span>
                  {l.qty} × {l.item.name}
                </span>
                <span>{rupees(l.item.price * l.qty)}</span>
              </div>
            ))}
            <div className="mt-3 flex justify-between border-t border-border pt-3 text-base font-bold">
              <span>Total</span>
              <span className="text-primary">{rupees(total)}</span>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-40 flex items-end bg-background/80 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-xl border-t border-border bg-card">
            <img
              src={detail.image}
              alt={detail.name}
              loading="lazy"
              width={944}
              height={704}
               className="h-48 w-full bg-elevated object-contain p-3"
            />
            <div className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl leading-tight">{detail.name}</h2>
                <span className="text-lg font-bold text-primary">{rupees(detail.price)}</span>
              </div>
              <p className="text-sm text-muted-foreground">{detail.description}</p>
               <dl className={`grid gap-3 text-center ${detail.calories > 0 ? "grid-cols-3" : "grid-cols-1"}`}>
                 {detail.calories > 0 && <Fact label="Calories" value={`${detail.calories} kcal`} />}
                 {detail.calories > 0 && <Fact label="Spice" value={spiceLabel(detail.spice)} />}
                <Fact label="Category" value={detail.category} />
              </dl>
              <div>
                <p className="text-xs tracking-[0.2em] text-muted-foreground">INGREDIENTS</p>
                <p className="mt-1 text-sm">{detail.ingredients}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setDetail(null)}
                  className="flex-1 rounded-full border border-border bg-elevated py-3 text-sm font-bold"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setQty(detail.id, 1);
                    setDetail(null);
                  }}
                  className="ember-gradient flex-1 rounded-full py-3 text-sm font-bold text-accent-foreground"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 p-4 backdrop-blur">
        {view === "menu" && (
          <button
            disabled={count === 0}
            onClick={() => setView("cart")}
            className="ember-gradient ember-shadow flex w-full items-center justify-between rounded-full px-6 py-3.5 font-bold text-accent-foreground disabled:opacity-40"
          >
            <span>{count === 0 ? "Cart is empty" : `View Cart · ${count} items`}</span>
            <span>{rupees(total)}</span>
          </button>
        )}
        {view === "cart" && (
          <button
            disabled={count === 0}
            onClick={() => setView("checkout")}
            className="ember-gradient ember-shadow w-full rounded-full px-6 py-3.5 font-bold text-accent-foreground disabled:opacity-40"
          >
            Checkout · {rupees(total)}
          </button>
        )}
        {view === "checkout" && (
          <button
            disabled={!name.trim() || count === 0}
            onClick={placeOrder}
            className="ember-gradient ember-shadow w-full rounded-full px-6 py-3.5 font-bold text-accent-foreground disabled:opacity-40"
          >
            Place Order · {rupees(total)}
          </button>
        )}
      </div>
    </div>
  );
}

function Stepper({
  qty,
  onDec,
  onInc,
}: {
  qty: number;
  onDec: () => void;
  onInc: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-full border border-border bg-elevated px-3 py-1.5">
      <button onClick={onDec} aria-label="Decrease quantity" className="text-lg text-primary">
        −
      </button>
      <span className="min-w-4 text-center text-sm font-bold">{qty}</span>
      <button onClick={onInc} aria-label="Increase quantity" className="text-lg text-primary">
        +
      </button>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-elevated px-2 py-3">
      <dt className="text-[10px] tracking-[0.15em] text-muted-foreground">{label.toUpperCase()}</dt>
      <dd className="mt-1 text-sm font-medium">{value}</dd>
    </div>
  );
}

function SectionTitle({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onBack}
        className="rounded-full border border-border bg-elevated px-3 py-1.5 text-sm"
      >
        ←
      </button>
      <h2 className="text-2xl">{title}</h2>
    </div>
  );
}

function SuccessScreen({ order, onDone }: { order: Order; onDone: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="ember-gradient ember-shadow flex size-20 items-center justify-center rounded-full text-3xl text-accent-foreground">
        ✓
      </div>
      <h1 className="mt-6 text-3xl">ORDER PLACED!</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Thanks {order.customerName}, your food is heading to the grill.
      </p>
      <div className="paper-card mt-6 w-full max-w-sm rounded-lg border border-border bg-card p-5">
        <p className="text-xs tracking-[0.2em] text-muted-foreground">ORDER ID</p>
        <p className="ember-text text-3xl">{order.id}</p>
        <div className="mt-4 space-y-1 text-sm text-muted-foreground">
          {order.lines.map((l, i) => (
            <div key={i} className="flex justify-between">
              <span>
                {l.qty} × {l.name}
              </span>
              <span>{rupees(l.price * l.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-border pt-3 font-bold">
          <span>{order.payment}</span>
          <span className="text-primary">{rupees(order.total)}</span>
        </div>
      </div>
      <button
        onClick={onDone}
        className="mt-6 rounded-full border border-border bg-elevated px-6 py-3 text-sm font-bold"
      >
        Order something else
      </button>
    </div>
  );
}
