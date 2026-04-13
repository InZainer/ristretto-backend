import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ── Clients ──────────────────────────────────────────────────────────────────
export const clients = sqliteTable("clients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull().default(""),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  birthDate: text("birth_date"),
  address: text("address"),
  notes: text("notes"),
  promoUsed: integer("promo_used", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

export const insertClientSchema = createInsertSchema(clients).omit({ id: true, createdAt: true });
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

// ── Cakes ─────────────────────────────────────────────────────────────────────
export const cakes = sqliteTable("cakes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  composition: text("composition").notNull().default(""),
  price: real("price").notNull(),
  weight: integer("weight").notNull().default(1500),
  size: text("size").notNull().default("18 см"),
  category: text("category").notNull().default("other"),
  image: text("image").notNull().default("/images/cake-raspberry.jpg"),
  available: integer("available", { mode: "boolean" }).notNull().default(true),
  availableSizes: text("available_sizes").notNull().default('["s","m","l"]'),
  availableFlavors: text("available_flavors").notNull().default('["nutella","vanilla-berries"]'),
  availableColors: text("available_colors").notNull().default('["white","cream","pink"]'),
  availableToppings: text("available_toppings").notNull().default('["none","fresh-berries"]'),
});

export const insertCakeSchema = createInsertSchema(cakes).omit({ id: true });
export type InsertCake = z.infer<typeof insertCakeSchema>;
export type Cake = typeof cakes.$inferSelect;

// ── Orders ────────────────────────────────────────────────────────────────────
export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderNumber: text("order_number").notNull().unique(),
  clientId: integer("client_id").references(() => clients.id),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email").notNull(),
  clientPhone: text("client_phone").notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  deliveryDate: text("delivery_date").notNull(),
  deliveryTime: text("delivery_time").notNull(),
  items: text("items").notNull(), // JSON: [{cakeId, cakeName, customization, quantity, price}]
  subtotal: real("subtotal").notNull(),
  discount: real("discount").notNull().default(0),
  total: real("total").notNull(),
  promoCode: text("promo_code"),
  status: text("status").notNull().default("new"), // new | confirmed | preparing | delivering | delivered | cancelled
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// ── Reviews ───────────────────────────────────────────────────────────────────
export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email"),
  text: text("text").notNull(),
  rating: integer("rating").notNull().default(5),
  image: text("image"),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true, createdAt: true });
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;

// ── Gallery ───────────────────────────────────────────────────────────────────
export const gallery = sqliteTable("gallery", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  src: text("src").notNull(),
  alt: text("alt").notNull().default(""),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
});

export const insertGallerySchema = createInsertSchema(gallery).omit({ id: true });
export type InsertGallery = z.infer<typeof insertGallerySchema>;
export type GalleryItem = typeof gallery.$inferSelect;
