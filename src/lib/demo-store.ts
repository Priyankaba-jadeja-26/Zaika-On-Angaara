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

const MENU_KEY = "aez_menu_v1";
const ORDERS_KEY = "aez_orders_v1";

type State = { menu: MenuItem[]; orders: Order[] };

let state: State = { menu: SEED_MENU, orders: [] };
let loaded = false;
const SERVER_STATE: State = { menu: SEED_MENU, orders: [] };
const listeners = new Set<() => void>();

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const menu = read<MenuItem[]>(MENU_KEY, SEED_MENU);
  state = { menu: menu.length ? menu : SEED_MENU, orders: read<Order[]>(ORDERS_KEY, []) };
}

function persist() {
  try {
    localStorage.setItem(MENU_KEY, JSON.stringify(state.menu));
    localStorage.setItem(ORDERS_KEY, JSON.stringify(state.orders));
  } catch {
    /* demo only */
  }
}

function setState(next: State) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export const store = {
  subscribe(listener: () => void) {
    load();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): State {
    load();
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
    return created;
  },
  setOrderStatus(id: string, status: OrderStatus) {
    setState({
      ...state,
      orders: state.orders.map((o) => (o.id === id ? { ...o, status } : o)),
    });
  },
  saveMenuItem(item: MenuItem) {
    const exists = state.menu.some((m) => m.id === item.id);
    setState({
      ...state,
      menu: exists ? state.menu.map((m) => (m.id === item.id ? item : m)) : [...state.menu, item],
    });
  },
  deleteMenuItem(id: string) {
    setState({ ...state, menu: state.menu.filter((m) => m.id !== id) });
  },
  toggleAvailable(id: string) {
    setState({
      ...state,
      menu: state.menu.map((m) => (m.id === id ? { ...m, available: !m.available } : m)),
    });
  },
};

export const rupees = (n: number) => `₹${n}`;
export const spiceLabel = (s: 1 | 2 | 3): string => ["Mild", "Medium", "Fiery"][s - 1] ?? "Mild";
export const isToday = (ts: number) => new Date(ts).toDateString() === new Date().toDateString();
