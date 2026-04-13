import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, like, or, desc } from "drizzle-orm";
import {
  clients, cakes, orders, reviews, gallery,
  type Client, type InsertClient,
  type Cake, type InsertCake,
  type Order, type InsertOrder,
  type Review, type InsertReview,
  type GalleryItem, type InsertGallery,
} from "@shared/schema";

const sqlite = new Database("ristretto.db");
const db = drizzle(sqlite);

// Run migrations
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    birth_date TEXT,
    address TEXT,
    notes TEXT,
    promo_used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS cakes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    composition TEXT NOT NULL DEFAULT '',
    price REAL NOT NULL,
    weight INTEGER NOT NULL DEFAULT 1500,
    size TEXT NOT NULL DEFAULT '18 см',
    category TEXT NOT NULL DEFAULT 'other',
    image TEXT NOT NULL DEFAULT '/images/cake-raspberry.jpg',
    available INTEGER NOT NULL DEFAULT 1,
    available_sizes TEXT NOT NULL DEFAULT '["s","m","l"]',
    available_flavors TEXT NOT NULL DEFAULT '["nutella","vanilla-berries"]',
    available_colors TEXT NOT NULL DEFAULT '["white","cream","pink"]',
    available_toppings TEXT NOT NULL DEFAULT '["none","fresh-berries"]'
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    client_id INTEGER REFERENCES clients(id),
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_phone TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_date TEXT NOT NULL,
    delivery_time TEXT NOT NULL,
    items TEXT NOT NULL,
    subtotal REAL NOT NULL,
    discount REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL,
    promo_code TEXT,
    status TEXT NOT NULL DEFAULT 'new',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_name TEXT NOT NULL,
    client_email TEXT,
    text TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
    image TEXT,
    published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS gallery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    src TEXT NOT NULL,
    alt TEXT NOT NULL DEFAULT '',
    published INTEGER NOT NULL DEFAULT 1
  );
`);

// Seed default cakes if empty
const cakeCount = sqlite.prepare("SELECT COUNT(*) as c FROM cakes").get() as { c: number };
if (cakeCount.c === 0) {
  const defaultCakes = [
    { name: "Торт Малиновый", description: "Нежный бисквит с малиновым конфи и сливочным кремом.", composition: "Миндальный бисквит, малиновое конфи, сливочный крем", price: 4200, weight: 1500, size: "18 см", category: "berry", image: "/images/cake-raspberry.jpg", available: 1, available_sizes: '["s","m","l"]', available_flavors: '["vanilla-berries","pistachio-raspberry","black-forest"]', available_colors: '["white","cream","pink","peach"]', available_toppings: '["none","fresh-berries","macarons","flowers","gold-leaf"]' },
    { name: "Торт Шоколадный", description: "Насыщенный шоколадный торт с ганашем.", composition: "Шоколадный бисквит, ганаш, шоколадная глазурь", price: 4500, weight: 1400, size: "18 см", category: "chocolate", image: "/images/cake-chocolate.jpg", available: 1, available_sizes: '["s","m","l"]', available_flavors: '["nutella","black-forest"]', available_colors: '["chocolate","white","cream"]', available_toppings: '["none","chocolate-decor","gold-leaf","macarons"]' },
    { name: "Торт Лимонный", description: "Воздушный лимонный бисквит с цитрусовым курдом.", composition: "Лимонный бисквит, лимонный курд, сливочный крем", price: 3900, weight: 1100, size: "18 см", category: "citrus", image: "/images/cake-lemon.jpg", available: 1, available_sizes: '["s","m"]', available_flavors: '["vanilla-berries","tropical"]', available_colors: '["white","cream"]', available_toppings: '["none","fresh-berries","flowers"]' },
    { name: "Торт Карамельный", description: "Многослойный торт с солёной карамелью.", composition: "Ванильный бисквит, солёная карамель, грецкие орехи", price: 4400, weight: 1300, size: "18 см", category: "caramel", image: "/images/cake-caramel.jpg", available: 1, available_sizes: '["s","m","l"]', available_flavors: '["nutella","vanilla-berries"]', available_colors: '["cream","peach","chocolate"]', available_toppings: '["none","chocolate-decor","gold-leaf"]' },
    { name: "Торт Фисташковый", description: "Изысканный торт с фисташковым кремом.", composition: "Фисташковый бисквит, фисташковый крем, белый шоколад", price: 4800, weight: 1200, size: "18 см", category: "nuts", image: "/images/cake-pistachio.jpg", available: 1, available_sizes: '["s","m","l"]', available_flavors: '["pistachio-raspberry","vanilla-berries"]', available_colors: '["mint","white","cream"]', available_toppings: '["none","macarons","flowers","gold-leaf"]' },
    { name: "Торт Йогуртовый", description: "Лёгкий йогуртовый торт с ягодами.", composition: "Йогуртовый бисквит, йогуртовый крем, свежие ягоды", price: 4000, weight: 1150, size: "18 см", category: "berry", image: "/images/cake-yogurt.jpg", available: 1, available_sizes: '["s","m"]', available_flavors: '["vanilla-berries","tropical"]', available_colors: '["white","cream","pink","lilac"]', available_toppings: '["none","fresh-berries","flowers","macarons"]' },
  ];
  const stmt = sqlite.prepare("INSERT INTO cakes (name, description, composition, price, weight, size, category, image, available, available_sizes, available_flavors, available_colors, available_toppings) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  for (const c of defaultCakes) {
    stmt.run(c.name, c.description, c.composition, c.price, c.weight, c.size, c.category, c.image, c.available, c.available_sizes, c.available_flavors, c.available_colors, c.available_toppings);
  }
}

// Seed demo reviews
const reviewCount = sqlite.prepare("SELECT COUNT(*) as c FROM reviews").get() as { c: number };
if (reviewCount.c === 0) {
  sqlite.exec(`
    INSERT INTO reviews (client_name, text, rating, published) VALUES
    ('Анна М.', 'Торт был не просто вкусным — он стал частью вечера. Спасибо!', 5, 1),
    ('Дмитрий К.', 'Доставка вовремя, упаковка идеальная. Закажу снова.', 5, 1),
    ('Мария С.', 'Невероятный вкус! Все гости были в восторге.', 5, 1),
    ('Елена В.', 'Торт выглядел точно как на фото. Фисташковый — шедевр!', 5, 0);
  `);
}

// Seed demo orders
const orderCount = sqlite.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number };
if (orderCount.c === 0) {
  sqlite.exec(`
    INSERT INTO orders (order_number, client_name, client_email, client_phone, delivery_address, delivery_date, delivery_time, items, subtotal, discount, total, status) VALUES
    ('RC-2026-001', 'Иван Петров', 'ivan@example.com', '+79991234567', 'ул. Ленина, 10, кв.5', '2026-04-15', '14:00 – 16:00', '[{"cakeName":"Торт Малиновый","quantity":1,"price":4200}]', 4200, 0, 4200, 'delivered'),
    ('RC-2026-002', 'Мария Соколова', 'maria@example.com', '+79997654321', 'пр. Мира, 25, кв.12', '2026-04-16', '10:00 – 12:00', '[{"cakeName":"Торт Фисташковый","quantity":1,"price":4800},{"cakeName":"Торт Шоколадный","quantity":1,"price":4500}]', 9300, 465, 8835, 'preparing'),
    ('RC-2026-003', 'Алексей Козлов', 'alex@example.com', '+79995551234', 'ул. Гагарина, 7, кв.3', '2026-04-18', '18:00 – 20:00', '[{"cakeName":"Торт Карамельный","quantity":2,"price":8800}]', 8800, 0, 8800, 'new');
  `);
}

// Seed demo clients
const clientCount = sqlite.prepare("SELECT COUNT(*) as c FROM clients").get() as { c: number };
if (clientCount.c === 0) {
  sqlite.exec(`
    INSERT INTO clients (first_name, last_name, email, phone, birth_date, address) VALUES
    ('Иван', 'Петров', 'ivan@example.com', '+79991234567', '1990-03-22', 'ул. Ленина, 10, кв.5'),
    ('Мария', 'Соколова', 'maria@example.com', '+79997654321', '1992-07-14', 'пр. Мира, 25, кв.12'),
    ('Алексей', 'Козлов', 'alex@example.com', '+79995551234', '1988-11-05', 'ул. Гагарина, 7, кв.3');
  `);
}

export interface IStorage {
  // Clients
  getClients(search?: string): Client[];
  getClient(id: number): Client | undefined;
  createClient(data: InsertClient): Client;
  updateClient(id: number, data: Partial<InsertClient>): Client | undefined;
  deleteClient(id: number): void;

  // Cakes
  getCakes(): Cake[];
  getCake(id: number): Cake | undefined;
  createCake(data: InsertCake): Cake;
  updateCake(id: number, data: Partial<InsertCake>): Cake | undefined;
  deleteCake(id: number): void;

  // Orders
  getOrders(status?: string): Order[];
  getOrder(id: number): Order | undefined;
  getOrdersByClient(clientId: number): Order[];
  createOrder(data: InsertOrder): Order;
  updateOrderStatus(id: number, status: string): Order | undefined;
  deleteOrder(id: number): void;

  // Reviews
  getReviews(publishedOnly?: boolean): Review[];
  createReview(data: InsertReview): Review;
  updateReviewPublished(id: number, published: boolean): Review | undefined;
  deleteReview(id: number): void;

  // Gallery
  getGallery(): GalleryItem[];
  createGalleryItem(data: InsertGallery): GalleryItem;
  deleteGalleryItem(id: number): void;

  // Stats
  getStats(): { totalOrders: number; totalRevenue: number; totalClients: number; pendingOrders: number };
}

export const storage: IStorage = {
  // ── Clients ──
  getClients(search) {
    if (search) {
      return db.select().from(clients).where(
        or(
          like(clients.firstName, `%${search}%`),
          like(clients.lastName, `%${search}%`),
          like(clients.email, `%${search}%`),
          like(clients.phone, `%${search}%`)
        )
      ).orderBy(desc(clients.createdAt)).all();
    }
    return db.select().from(clients).orderBy(desc(clients.createdAt)).all();
  },
  getClient(id) {
    return db.select().from(clients).where(eq(clients.id, id)).get();
  },
  createClient(data) {
    return db.insert(clients).values(data).returning().get();
  },
  updateClient(id, data) {
    return db.update(clients).set(data).where(eq(clients.id, id)).returning().get();
  },
  deleteClient(id) {
    db.delete(clients).where(eq(clients.id, id)).run();
  },

  // ── Cakes ──
  getCakes() {
    return db.select().from(cakes).all();
  },
  getCake(id) {
    return db.select().from(cakes).where(eq(cakes.id, id)).get();
  },
  createCake(data) {
    return db.insert(cakes).values(data).returning().get();
  },
  updateCake(id, data) {
    return db.update(cakes).set(data).where(eq(cakes.id, id)).returning().get();
  },
  deleteCake(id) {
    db.delete(cakes).where(eq(cakes.id, id)).run();
  },

  // ── Orders ──
  getOrders(status) {
    if (status && status !== "all") {
      return db.select().from(orders).where(eq(orders.status, status)).orderBy(desc(orders.createdAt)).all();
    }
    return db.select().from(orders).orderBy(desc(orders.createdAt)).all();
  },
  getOrder(id) {
    return db.select().from(orders).where(eq(orders.id, id)).get();
  },
  getOrdersByClient(clientId) {
    return db.select().from(orders).where(eq(orders.clientId, clientId)).orderBy(desc(orders.createdAt)).all();
  },
  createOrder(data) {
    return db.insert(orders).values(data).returning().get();
  },
  updateOrderStatus(id, status) {
    return db.update(orders).set({ status }).where(eq(orders.id, id)).returning().get();
  },
  deleteOrder(id) {
    db.delete(orders).where(eq(orders.id, id)).run();
  },

  // ── Reviews ──
  getReviews(publishedOnly) {
    if (publishedOnly) {
      return db.select().from(reviews).where(eq(reviews.published, true)).orderBy(desc(reviews.createdAt)).all();
    }
    return db.select().from(reviews).orderBy(desc(reviews.createdAt)).all();
  },
  createReview(data) {
    return db.insert(reviews).values(data).returning().get();
  },
  updateReviewPublished(id, published) {
    return db.update(reviews).set({ published }).where(eq(reviews.id, id)).returning().get();
  },
  deleteReview(id) {
    db.delete(reviews).where(eq(reviews.id, id)).run();
  },

  // ── Gallery ──
  getGallery() {
    return db.select().from(gallery).all();
  },
  createGalleryItem(data) {
    return db.insert(gallery).values(data).returning().get();
  },
  deleteGalleryItem(id) {
    db.delete(gallery).where(eq(gallery.id, id)).run();
  },

  // ── Stats ──
  getStats() {
    const allOrders = db.select().from(orders).all();
    const allClients = db.select().from(clients).all();
    return {
      totalOrders: allOrders.length,
      totalRevenue: allOrders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total, 0),
      totalClients: allClients.length,
      pendingOrders: allOrders.filter(o => ["new", "confirmed", "preparing"].includes(o.status)).length,
    };
  },
};
