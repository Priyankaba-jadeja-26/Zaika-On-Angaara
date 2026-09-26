import { supabase } from "@/integrations/supabase/client";
import tortilla from "@/assets/paneer-tortilla.png.asset.json";
import sevPuri from "@/assets/bombay-sev-puri.png.asset.json";
import watermelonMint from "@/assets/watermelon-mint.png.asset.json";
import sharbat from "@/assets/mohabbat-sharbat.png.asset.json";
import mojito from "@/assets/refreshing-mojito.png.asset.json";
import classicCombo from "@/assets/classic-combo.png.asset.json";
import chatpataCombo from "@/assets/chatpata-combo.png.asset.json";

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  ingredients: string;
  calories: number;
  spice: 1 | 2 | 3;
  image: string;
  available: boolean;
};

export type OrderStatus = "Pending" | "Preparing" | "Ready" | "Completed" | "Rejected";

export type OrderLine = {
  name: string;
  price: number;
  qty: number;
  notes?: string | undefined;
};

export type Order = {
  id: string;
  customerName: string;
  payment: "Cash" | "UPI";
  lines: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: number;
};

export const CATEGORIES = ["Tortilla", "Chaat", "Drinks", "Angara Combos"];

// Poster illustrations are used as fallbacks if a seeded row has no image URL.
const LOCAL_IMAGES: Record<string, string> = {
  "poster-tortilla-half": tortilla.url,
  "poster-tortilla-full": tortilla.url,
  "poster-sev-puri": sevPuri.url,
  "poster-watermelon-mint": watermelonMint.url,
  "poster-sharbat": sharbat.url,
  "poster-mojito": mojito.url,
  "poster-classic-combo": classicCombo.url,
  "poster-chatpata-combo": chatpataCombo.url,
};

export const SEED_MENU: MenuItem[] = [
  {
    id: "poster-tortilla-half",
    name: "Paneer Loaded Tortilla — Half",
    category: "Tortilla",
    price: 40,
    description: "Paneer, capsicum, onion, cabbage and creamy signature sauces.",
    ingredients: "Paneer, capsicum, onion, cabbage, creamy signature sauces",
    calories: 0,
    spice: 1,
    image: tortilla.url,
    available: true,
  },
  {
    id: "poster-tortilla-full",
    name: "Paneer Loaded Tortilla — Full",
    category: "Tortilla",
    price: 70,
    description: "Paneer, capsicum, onion, cabbage and creamy signature sauces.",
    ingredients: "Paneer, capsicum, onion, cabbage, creamy signature sauces",
    calories: 0,
    spice: 1,
    image: tortilla.url,
    available: true,
  },
  {
    id: "poster-sev-puri",
    name: "Bombay Sev Puri",
    category: "Chaat",
    price: 30,
    description: "Crispy puri, aloo, onion, chutneys, sev and coriander.",
    ingredients: "Crispy puri, aloo, onion, chutneys, sev, coriander",
    calories: 0,
    spice: 1,
    image: sevPuri.url,
    available: true,
  },
  {
    id: "poster-watermelon-mint",
    name: "Watermelon Mint Refreshing Drink",
    category: "Drinks",
    price: 20,
    description: "Fresh watermelon, mint, lemon and chaat masala.",
    ingredients: "Fresh watermelon, mint, lemon, chaat masala",
    calories: 0,
    spice: 1,
    image: watermelonMint.url,
    available: true,
  },
  {
    id: "poster-sharbat",
    name: "Mohabbat Ka Sharbat",
    category: "Drinks",
    price: 30,
    description: "Milk, watermelon, rose syrup and khadi khaand.",
    ingredients: "Milk, watermelon, rose syrup, khadi khaand",
    calories: 0,
    spice: 1,
    image: sharbat.url,
    available: true,
  },
  {
    id: "poster-mojito",
    name: "Refreshing Mojito",
    category: "Drinks",
    price: 40,
    description: "Watermelon, mint, lemon, soda and ice.",
    ingredients: "Watermelon, mint, lemon, soda, ice",
    calories: 0,
    spice: 1,
    image: mojito.url,
    available: true,
  },
  {
    id: "poster-classic-combo",
    name: "Classic Combo",
    category: "Angara Combos",
    price: 70,
    description: "Half Paneer Loaded Tortilla + Refreshing Mojito.",
    ingredients: "Paneer, capsicum, onion, cabbage, creamy signature sauces; watermelon, mint, lemon, soda, ice",
    calories: 0,
    spice: 1,
    image: classicCombo.url,
    available: true,
  },
  {
    id: "poster-chatpata-combo",
    name: "Chatpata Combo",
    category: "Angara Combos",
    price: 80,
    description: "Half Paneer Loaded Tortilla + Bombay Sev Puri + Watermelon Mint Refreshing Drink.",
    ingredients: "Paneer, capsicum, onion, cabbage, creamy signature sauces; crispy puri, aloo, chutneys, sev, coriander; watermelon, mint, lemon, chaat masala",
    calories: 0,
    spice: 1,
    image: chatpataCombo.url,
    available: true,
  },
];

const ORDERS_KEY = "aez_orders_v1";

type State = { menu: MenuItem[]; orders: Order[]; menuLoaded: boolean };

type MenuRow = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  ingredients: string;
  calories: number;
  spice: number;
  image: string;
  available: boolean;
};

function rowToItem(row: MenuRow): MenuItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    description: row.description,
    ingredients: row.ingredients,
    calories: row.calories,
    spice: (row.spice === 2 || row.spice === 3 ? row.spice : 1) as 1 | 2 | 3,
    image: row.image || LOCAL_IMAGES[row.id] || "",
    available: row.available,
  };
}

let state: State = { menu: SEED_MENU, orders: [], menuLoaded: false };
let ordersLoaded = false;
let menuChannel: ReturnType<typeof supabase.channel> | null = null;
const SERVER_STATE: State = { menu: SEED_MENU, orders: [], menuLoaded: false };
const listeners = new Set<() => void>();

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function loadOrders() {
  if (ordersLoaded || typeof window === "undefined") return;
  ordersLoaded = true;
  state = { ...state, orders: read<Order[]>(ORDERS_KEY, []) };
}

function persistOrders() {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(state.orders));
  } catch {
    /* demo only */
  }
}

function setState(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

async function refreshMenu() {
  const { data, error } = await supabase
    .from("menu_items")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) return;
  const rows = (data ?? []) as MenuRow[];
  setState({ ...state, menu: rows.map(rowToItem), menuLoaded: true });
}

function ensureMenuSync() {
  if (typeof window === "undefined" || menuChannel) return;
  void refreshMenu();
  menuChannel = supabase
    .channel("menu_items_live")
    .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => {
      void refreshMenu();
    })
    .subscribe();
}

export const store = {
  subscribe(listener: () => void) {
    loadOrders();
    ensureMenuSync();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): State {
    loadOrders();
    return state;
  },
  getServerSnapshot(): State {
    return SERVER_STATE;
  },
  placeOrder(order: Omit<Order, "id" | "status" | "createdAt">): Order {
    const created: Order = {
      ...order,
      id: `AEZ-${Math.floor(1000 + Math.random() * 9000)}`,
      status: "Pending",
      createdAt: Date.now(),
    };
    setState({ ...state, orders: [created, ...state.orders] });
    persistOrders();
    return created;
  },
  setOrderStatus(id: string, status: OrderStatus) {
    setState({
      ...state,
      orders: state.orders.map((o) => (o.id === id ? { ...o, status } : o)),
    });
    persistOrders();
  },
  async saveMenuItem(item: MenuItem) {
    const { image, ...rest } = item;
    const row = { ...rest, image: LOCAL_IMAGES[item.id] ? "" : image };
    const { error } = await supabase.from("menu_items").upsert(row);
    if (!error) await refreshMenu();
    return error;
  },
  async deleteMenuItem(id: string) {
    const { error } = await supabase.from("menu_items").delete().eq("id", id);
    if (!error) await refreshMenu();
    return error;
  },
  async toggleAvailable(id: string) {
    const item = state.menu.find((m) => m.id === id);
    if (!item) return;
    const { error } = await supabase
      .from("menu_items")
      .update({ available: !item.available })
      .eq("id", id);
    if (!error) await refreshMenu();
    return error;
  },
};

export const rupees = (n: number) => `₹${n}`;
export const spiceLabel = (s: 1 | 2 | 3): string => ["Mild", "Medium", "Fiery"][s - 1] ?? "Mild";
export const isToday = (ts: number) => new Date(ts).toDateString() === new Date().toDateString();
