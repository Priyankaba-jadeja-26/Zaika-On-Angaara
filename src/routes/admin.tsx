import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, useSyncExternalStore } from "react";
import { getAdminStatus, lockAdmin, unlockAdmin } from "@/lib/admin-gate.functions";
import {
  CATEGORIES,
  isToday,
  rupees,
  spiceLabel,
  store,
  type MenuItem,
  type OrderStatus,
} from "@/lib/demo-store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Stall Admin — Angaara-e-Zaika" },
      {
        name: "description",
        content: "Manage incoming orders, order status and the menu for the Angaara-e-Zaika stall.",
      },
      { property: "og:title", content: "Stall Admin — Angaara-e-Zaika" },
      { property: "og:description", content: "Live orders and menu control for the stall." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: () => getAdminStatus(),
  errorComponent: () => <p className="p-10 text-center">Something went wrong.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Not found.</p>,
  component: AdminGate,
});

function AdminGate() {
  const { unlocked } = Route.useLoaderData();
  const router = useRouter();
  const unlock = useServerFn(unlockAdmin);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  if (unlocked) return <AdminPage />;

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const { ok } = await unlock({ data: { pin } });
          setBusy(false);
          if (ok) await router.invalidate();
          else {
            setError(true);
            setPin("");
          }
        }}
        className="paper-card w-full max-w-xs rounded-lg border border-border bg-card p-6 text-center"
      >
        <div className="text-xl text-primary" aria-hidden="true">✿ ♨ ✿</div>
        <h1 className="mt-1 text-3xl leading-none text-primary">ZAIKA ON ANGARA</h1>
        <p className="mt-1 text-xs tracking-[0.2em] text-muted-foreground">STALL TEAM ONLY</p>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setError(false);
          }}
          placeholder="Enter PIN"
          className="mt-6 w-full rounded-xl border border-input bg-background px-3 py-3 text-center text-lg tracking-[0.4em] outline-none focus:border-primary"
        />
        {error && <p className="mt-2 text-sm text-destructive">Wrong PIN, try again.</p>}
        <button
          type="submit"
          disabled={!pin || busy}
          className="ember-gradient mt-4 w-full rounded-full py-3 text-sm font-bold text-accent-foreground disabled:opacity-40"
        >
          {busy ? "Checking…" : "Unlock"}
        </button>
      </form>
    </div>
  );
}

const STATUS_FLOW: OrderStatus[] = ["Pending", "Preparing", "Ready", "Completed"];

function AdminPage() {
  const router = useRouter();
  const lock = useServerFn(lockAdmin);
  const { menu, orders } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const [tab, setTab] = useState<"orders" | "menu">("orders");

  const todays = orders.filter((o) => isToday(o.createdAt));
  const revenue = todays
    .filter((o) => o.status !== "Rejected")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="min-h-screen pb-10">
      <header className="floral-header border-b border-border px-5 py-5">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl leading-none text-primary">ZAIKA ON ANGARA</h1>
            <p className="text-xs tracking-[0.2em] text-muted-foreground">STALL ADMIN</p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="rounded-full border border-border bg-elevated px-4 py-2 text-xs font-bold"
            >
              Customer menu
            </Link>
            <button
              onClick={async () => {
                await lock();
                await router.invalidate();
              }}
              className="rounded-full border border-border px-4 py-2 text-xs font-bold text-muted-foreground"
            >
              Lock
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-5">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Today's orders" value={String(todays.length)} />
          <Stat
            label="Pending"
            value={String(todays.filter((o) => o.status === "Pending").length)}
          />
          <Stat label="Today's total" value={rupees(revenue)} />
        </div>

        <div className="mt-5 flex gap-2">
          {(["orders", "menu"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full border px-5 py-2 text-sm font-bold capitalize transition-colors ${
                tab === t
                  ? "ember-gradient border-transparent text-accent-foreground"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "orders" ? (
          <div className="mt-5 space-y-4">
            {orders.length === 0 && (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No orders yet. Orders placed from the menu appear here.
              </p>
            )}
            {orders.map((o) => (
              <div key={o.id} className="paper-card rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold">
                      {o.id} · {o.customerName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {o.payment}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      o.status === "Rejected"
                        ? "bg-destructive text-destructive-foreground"
                        : o.status === "Completed"
                          ? "bg-success text-success-foreground"
                          : "bg-elevated text-primary"
                    }`}
                  >
                    {o.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-sm">
                  {o.lines.map((l, i) => (
                    <div key={i}>
                      <div className="flex justify-between">
                        <span>
                          {l.qty} × {l.name}
                        </span>
                        <span className="text-muted-foreground">{rupees(l.price * l.qty)}</span>
                      </div>
                      {l.notes && <p className="text-xs text-primary">Note: {l.notes}</p>}
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex justify-between border-t border-border pt-3 font-bold">
                  <span>Total</span>
                  <span className="text-primary">{rupees(o.total)}</span>
                </div>

                {o.status === "Pending" ? (
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => store.setOrderStatus(o.id, "Preparing")}
                      className="ember-gradient flex-1 rounded-full py-2.5 text-sm font-bold text-accent-foreground"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => store.setOrderStatus(o.id, "Rejected")}
                      className="flex-1 rounded-full border border-destructive py-2.5 text-sm font-bold text-destructive"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {STATUS_FLOW.map((s) => (
                      <button
                        key={s}
                        onClick={() => store.setOrderStatus(o.id, s)}
                        className={`rounded-full border px-4 py-1.5 text-xs font-bold ${
                          o.status === s
                            ? "border-primary text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <MenuManager menu={menu} />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="paper-card rounded-lg border border-border bg-card px-3 py-4 text-center">
      <p className="text-[10px] tracking-[0.15em] text-muted-foreground">{label.toUpperCase()}</p>
      <p className="mt-1 text-xl font-bold text-primary">{value}</p>
    </div>
  );
}

const blank = (): MenuItem => ({
  id: `m${Date.now()}`,
  name: "",
  category: CATEGORIES[0] ?? "Tortilla",
  price: 0,
  description: "",
  ingredients: "",
  calories: 0,
  spice: 1,
  image: "",
  available: true,
});

function MenuManager({ menu }: { menu: MenuItem[] }) {
  const [editing, setEditing] = useState<MenuItem | null>(null);

  return (
    <div className="mt-5 space-y-4">
      <button
        onClick={() => setEditing(blank())}
        className="ember-gradient w-full rounded-full py-3 text-sm font-bold text-accent-foreground"
      >
        + Add menu item
      </button>

      {menu.map((m) => (
        <div key={m.id} className="paper-card flex gap-3 rounded-lg border border-border bg-card p-3">
          {m.image ? (
            <img
              src={m.image}
              alt={m.name}
              loading="lazy"
              width={944}
              height={704}
               className="size-20 shrink-0 rounded-xl bg-elevated object-contain"
            />
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-elevated text-xs text-muted-foreground">
              No photo
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate font-bold">{m.name}</p>
              <span className="shrink-0 font-bold text-primary">{rupees(m.price)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
               {m.category}{m.calories > 0 ? ` · ${spiceLabel(m.spice)} · ${m.calories} kcal` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                onClick={() => store.toggleAvailable(m.id)}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  m.available ? "border-success text-success" : "border-border text-muted-foreground"
                }`}
              >
                {m.available ? "Available" : "Unavailable"}
              </button>
              <button
                onClick={() => setEditing(m)}
                className="rounded-full border border-border px-3 py-1 text-xs font-bold text-muted-foreground"
              >
                Edit
              </button>
              <button
                onClick={() => store.deleteMenuItem(m.id)}
                className="rounded-full border border-destructive px-3 py-1 text-xs font-bold text-destructive"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ))}

      {editing && <ItemEditor item={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ItemEditor({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const [draft, setDraft] = useState(item);
  const set = <K extends keyof MenuItem>(key: K, value: MenuItem[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-background/80 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-border bg-card p-5 sm:rounded-lg">
        <h2 className="text-2xl">{item.name ? "Edit item" : "New item"}</h2>
        <div className="mt-4 space-y-3">
          <Field label="Name">
            <input
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹)">
              <input
                type="number"
                value={draft.price}
                onChange={(e) => set("price", Number(e.target.value))}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </Field>
            <Field label="Calories">
              <input
                type="number"
                value={draft.calories}
                onChange={(e) => set("calories", Number(e.target.value))}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                value={draft.category}
                onChange={(e) => set("category", e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Spice level">
              <select
                value={draft.spice}
                onChange={(e) => set("spice", Number(e.target.value) as 1 | 2 | 3)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value={1}>Mild</option>
                <option value={2}>Medium</option>
                <option value={3}>Fiery</option>
              </select>
            </Field>
          </div>
          <Field label="Short description">
            <textarea
              value={draft.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </Field>
          <Field label="Ingredients">
            <textarea
              value={draft.ingredients}
              onChange={(e) => set("ingredients", e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </Field>
          <Field label="Photo URL (optional)">
            <input
              value={draft.image}
              onChange={(e) => set("image", e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </Field>
        </div>
        <div className="mt-5 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-full border border-border bg-elevated py-3 text-sm font-bold"
          >
            Cancel
          </button>
          <button
            disabled={!draft.name.trim()}
            onClick={() => {
              store.saveMenuItem({ ...draft, name: draft.name.trim() });
              onClose();
            }}
            className="ember-gradient flex-1 rounded-full py-3 text-sm font-bold text-accent-foreground disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.15em] text-muted-foreground">{label.toUpperCase()}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
