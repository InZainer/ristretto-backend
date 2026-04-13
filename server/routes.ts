import type { Express, Request, Response } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertClientSchema, insertCakeSchema, insertOrderSchema, insertReviewSchema, insertGallerySchema } from "@shared/schema";
import { z } from "zod";

// ── SSE Live Events ──────────────────────────────────────────────────────────
const sseClients = new Set<Response>();

function broadcast(event: string, data: unknown) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(client => {
    try { client.write(payload); } catch {}
  });
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {

  // ── SSE endpoint ───────────────────────────────────────────────────────────
  app.get("/api/events", (req: Request, res: Response) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();
    res.write("event: connected\ndata: {}\n\n");
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
  });

  // ── Stats ──────────────────────────────────────────────────────────────────
  app.get("/api/stats", (_req, res) => {
    res.json(storage.getStats());
  });

  // ── Clients ────────────────────────────────────────────────────────────────
  app.get("/api/clients", (req, res) => {
    const search = req.query.search as string | undefined;
    res.json(storage.getClients(search));
  });

  app.get("/api/clients/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const client = storage.getClient(id);
    if (!client) return res.status(404).json({ error: "Not found" });
    res.json(client);
  });

  app.post("/api/clients", (req, res) => {
    const parsed = insertClientSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error });
    const client = storage.createClient(parsed.data);
    res.status(201).json(client);
  });

  app.patch("/api/clients/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const updated = storage.updateClient(id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  app.delete("/api/clients/:id", (req, res) => {
    storage.deleteClient(parseInt(req.params.id));
    res.status(204).send();
  });

  app.get("/api/clients/:id/orders", (req, res) => {
    const orders = storage.getOrdersByClient(parseInt(req.params.id));
    res.json(orders);
  });

  // ── Cakes ──────────────────────────────────────────────────────────────────
  app.get("/api/cakes", (_req, res) => {
    res.json(storage.getCakes());
  });

  app.get("/api/cakes/:id", (req, res) => {
    const cake = storage.getCake(parseInt(req.params.id));
    if (!cake) return res.status(404).json({ error: "Not found" });
    res.json(cake);
  });

  app.post("/api/cakes", (req, res) => {
    const parsed = insertCakeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error });
    const cake = storage.createCake(parsed.data);
    res.status(201).json(cake);
  });

  app.patch("/api/cakes/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const updated = storage.updateCake(id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    broadcast("catalog:update", updated);
    res.json(updated);
  });

  app.delete("/api/cakes/:id", (req, res) => {
    storage.deleteCake(parseInt(req.params.id));
    res.status(204).send();
  });

  // ── Orders ─────────────────────────────────────────────────────────────────
  app.get("/api/orders", (req, res) => {
    const status = req.query.status as string | undefined;
    res.json(storage.getOrders(status));
  });

  app.get("/api/orders/:id", (req, res) => {
    const order = storage.getOrder(parseInt(req.params.id));
    if (!order) return res.status(404).json({ error: "Not found" });
    res.json(order);
  });

  app.post("/api/orders", (req, res) => {
    const body = {
      ...req.body,
      orderNumber: req.body.orderNumber || `RC-${Date.now()}`,
    };
    const parsed = insertOrderSchema.safeParse(body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error });
    const order = storage.createOrder(parsed.data);
    broadcast("order:new", order);
    res.status(201).json(order);
  });

  app.patch("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    const updated = storage.updateOrderStatus(parseInt(req.params.id), status);
    if (!updated) return res.status(404).json({ error: "Not found" });
    broadcast("order:status", { id: updated.id, orderNumber: updated.orderNumber, status });
    res.json(updated);
  });

  app.delete("/api/orders/:id", (req, res) => {
    storage.deleteOrder(parseInt(req.params.id));
    res.status(204).send();
  });

  // ── Reviews ────────────────────────────────────────────────────────────────
  app.get("/api/reviews", (req, res) => {
    const publishedOnly = req.query.published === "true";
    res.json(storage.getReviews(publishedOnly));
  });

  app.post("/api/reviews", (req, res) => {
    const parsed = insertReviewSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error });
    const review = storage.createReview(parsed.data);
    broadcast("review:new", review);
    res.status(201).json(review);
  });

  app.patch("/api/reviews/:id/publish", (req, res) => {
    const { published } = req.body;
    const updated = storage.updateReviewPublished(parseInt(req.params.id), published);
    if (!updated) return res.status(404).json({ error: "Not found" });
    broadcast("review:publish", { id: updated.id, published });
    res.json(updated);
  });

  app.delete("/api/reviews/:id", (req, res) => {
    storage.deleteReview(parseInt(req.params.id));
    res.status(204).send();
  });

  // ── Gallery ────────────────────────────────────────────────────────────────
  app.get("/api/gallery", (_req, res) => {
    res.json(storage.getGallery());
  });

  app.post("/api/gallery", (req, res) => {
    const parsed = insertGallerySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error });
    const item = storage.createGalleryItem(parsed.data);
    res.status(201).json(item);
  });

  app.delete("/api/gallery/:id", (req, res) => {
    storage.deleteGalleryItem(parseInt(req.params.id));
    res.status(204).send();
  });

  return httpServer;
}

