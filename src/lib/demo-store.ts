import { supabase } from "@/integrations/supabase/client";
import paneerTikka from "@/assets/paneer-tikka.jpg";
import tandooriChicken from "@/assets/tandoori-chicken.jpg";
import dahiPuri from "@/assets/dahi-puri.jpg";
import alooTikki from "@/assets/aloo-tikki.jpg";
import chickenRoll from "@/assets/chicken-roll.jpg";
import paneerRoll from "@/assets/paneer-roll.jpg";
import pavBhaji from "@/assets/pav-bhaji.jpg";
import masalaChai from "@/assets/masala-chai.jpg";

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

export const CATEGORIES = ["Angaara Grills", "Chaat", "Rolls", "Street Mains", "Drinks"];

// Bundled photos for the original seed dishes (DB rows store no image for these).
const LOCAL_IMAGES: Record<string, string> = {
  m1: paneerTikka,
  m2: tandooriChicken,
  m3: dahiPuri,
  m4: alooTikki,
  m5: chickenRoll,
  m6: paneerRoll,
  m7: pavBhaji,
  m8: masalaChai,
};

export const SEED_MENU: MenuItem[] = [
  {
    id: "m1",
    name: "Angaara Paneer Tikka",
    category: "Angaara Grills",
    price: 189,
    description: "Charcoal-charred paneer in a fiery red masala marinade.",
    ingredients: "Paneer, curd, red chilli, garlic, capsicum, onion, mustard oil",
    calories: 420,
    spice: 2,
    image: paneerTikka,
    available: true,
  },
  {
    id: "m2",
    name: "Tandoori Chicken Angaar",
    category: "Angaara Grills",
    price: 259,
    description: "Half bird flame-grilled with our signature angaara rub.",
    ingredients: "Chicken, curd, kashmiri chilli, ginger-garlic, garam masala, lemon",
    calories: 610,
    spice: 3,
    image: tandooriChicken,
    available: true,
  },
  {
    id: "m3",
    name: "Dahi Puri Chaat",
    category: "Chaat",
    price: 99,
    description: "Crisp puris loaded with chilled dahi, chutneys and pomegranate.",
    ingredients: "Puri, curd, potato, tamarind chutney, mint chutney, sev, pomegranate",
    calories: 280,
    spice: 1,
    image: dahiPuri,
    available: true,
  },
  {
    id: "m4",
    name: "Tawa Aloo Tikki Chaat",
    category: "Chaat",
    price: 89,
    description: "Griddle-crisped potato tikki smothered in chutney and curd.",
    ingredients: "Potato, peas, chaat masala, curd, chutneys, onion, coriander",
    calories: 340,
    spice: 2,
    image: alooTikki,
    available: true,
  },
  {
    id: "m5",
    name: "Angaara Chicken Roll",
    category: "Rolls",
    price: 159,
    description: "Smoky chicken tikka rolled in flaky paratha with onion salad.",
    ingredients: "Chicken, paratha, onion, green chutney, chilli sauce, lemon",
    calories: 520,
    spice: 3,
    image: chickenRoll,
    available: true,
  },
  {
    id: "m6",
    name: "Paneer Kathi Roll",
    category: "Rolls",
    price: 139,
    description: "Masala paneer and capsicum wrapped hot off the tawa.",
    ingredients: "Paneer, paratha, capsicum, onion, tikka masala, mint chutney",
    calories: 480,
    spice: 2,
    image: paneerRoll,
    available: true,
  },
  {
    id: "m7",
    name: "Butter Pav Bhaji",
    category: "Street Mains",
    price: 129,
    description: "Slow-mashed bhaji with a generous butter melt and toasted pav.",
    ingredients: "Potato, tomato, peas, capsicum, pav bhaji masala, butter, pav",
    calories: 560,
    spice: 2,
    image: pavBhaji,
    available: true,
  },
  {
    id: "m8",
    name: "Kulhad Masala Chai",
    category: "Drinks",
    price: 35,
    description: "Strong ginger-cardamom chai served in a clay kulhad.",
    ingredients: "Milk, assam tea, ginger, cardamom, sugar",
    calories: 120,
    spice: 1,
    image: masalaChai,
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
  if (rows.length === 0) return;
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
