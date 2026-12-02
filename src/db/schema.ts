import { relations } from "drizzle-orm";
import {
  boolean,
  char,
  date,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// Uang disimpan sebagai rupiah bulat (int). Waktu disimpan dalam UTC.

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  username: varchar("username", { length: 40 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 200 }).notNull(),
  role: mysqlEnum("role", ["admin", "kasir"]).notNull().default("kasir"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = mysqlTable(
  "sessions",
  {
    // SHA-256 dari token di cookie; token aslinya tidak pernah disimpan.
    id: char("id", { length: 64 }).primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 60 }).notNull().unique(),
  // Menentukan atribut yang ditampilkan: biji punya asal, proses dan tingkat sangrai.
  kind: mysqlEnum("kind", ["minuman", "biji", "lainnya"]).notNull().default("minuman"),
  sort: int("sort").notNull().default(0),
});

export const ROAST_LEVELS = ["light", "medium", "medium-dark", "dark"] as const;

export const products = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    sku: varchar("sku", { length: 24 }).notNull().unique(),
    name: varchar("name", { length: 100 }).notNull(),
    categoryId: int("category_id")
      .notNull()
      .references(() => categories.id),
    price: int("price").notNull(),
    // Minuman dibuat per pesanan, jadi stoknya tidak dilacak.
    trackStock: boolean("track_stock").notNull().default(false),
    stock: int("stock").notNull().default(0),
    lowStockAt: int("low_stock_at").notNull().default(5),
    description: varchar("description", { length: 255 }),
    origin: varchar("origin", { length: 80 }),
    process: varchar("process", { length: 40 }),
    roastLevel: mysqlEnum("roast_level", ROAST_LEVELS),
    tastingNotes: varchar("tasting_notes", { length: 120 }),
    weightGram: int("weight_gram"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId)],
);

export const roastBatches = mysqlTable(
  "roast_batches",
  {
    id: int("id").autoincrement().primaryKey(),
    code: varchar("code", { length: 24 }).notNull().unique(),
    productId: int("product_id")
      .notNull()
      .references(() => products.id),
    greenBean: varchar("green_bean", { length: 100 }).notNull(),
    roastDate: date("roast_date", { mode: "string" }).notNull(),
    roastLevel: mysqlEnum("roast_level", ROAST_LEVELS).notNull(),
    greenWeightGram: int("green_weight_gram").notNull(),
    roastedWeightGram: int("roasted_weight_gram").notNull(),
    bagsProduced: int("bags_produced").notNull(),
    notes: varchar("notes", { length: 255 }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("roast_product_idx").on(t.productId)],
);

export const sales = mysqlTable(
  "sales",
  {
    id: int("id").autoincrement().primaryKey(),
    // Diisi setelah baris dibuat: LRS-<yymmdd>-<id>.
    invoiceNo: varchar("invoice_no", { length: 24 }).unique(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id),
    customerName: varchar("customer_name", { length: 60 }),
    orderType: mysqlEnum("order_type", ["dine_in", "takeaway"]).notNull().default("dine_in"),
    subtotal: int("subtotal").notNull(),
    discount: int("discount").notNull().default(0),
    total: int("total").notNull(),
    paymentMethod: mysqlEnum("payment_method", ["tunai", "qris", "debit"]).notNull(),
    paid: int("paid").notNull(),
    changeDue: int("change_due").notNull().default(0),
    status: mysqlEnum("status", ["lunas", "batal"]).notNull().default("lunas"),
    voidReason: varchar("void_reason", { length: 160 }),
    voidedBy: int("voided_by").references(() => users.id),
    voidedAt: timestamp("voided_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("sales_created_idx").on(t.createdAt), index("sales_user_idx").on(t.userId)],
);

export const saleItems = mysqlTable(
  "sale_items",
  {
    id: int("id").autoincrement().primaryKey(),
    saleId: int("sale_id")
      .notNull()
      .references(() => sales.id, { onDelete: "cascade" }),
    productId: int("product_id")
      .notNull()
      .references(() => products.id),
    // Nama dan harga saat dijual, supaya struk lama tidak berubah ketika produk diedit.
    name: varchar("name", { length: 100 }).notNull(),
    price: int("price").notNull(),
    qty: int("qty").notNull(),
    note: varchar("note", { length: 120 }),
    subtotal: int("subtotal").notNull(),
  },
  (t) => [index("sale_items_sale_idx").on(t.saleId), index("sale_items_product_idx").on(t.productId)],
);

export const stockMovements = mysqlTable(
  "stock_movements",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("product_id")
      .notNull()
      .references(() => products.id),
    type: mysqlEnum("type", ["masuk", "keluar", "opname", "penjualan", "sangrai", "batal"]).notNull(),
    // Bertanda: positif menambah stok, negatif mengurangi.
    qty: int("qty").notNull(),
    stockAfter: int("stock_after").notNull(),
    note: varchar("note", { length: 160 }),
    saleId: int("sale_id").references(() => sales.id, { onDelete: "set null" }),
    roastBatchId: int("roast_batch_id").references(() => roastBatches.id, { onDelete: "set null" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("stock_product_idx").on(t.productId), index("stock_created_idx").on(t.createdAt)],
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  roastBatches: many(roastBatches),
  stockMovements: many(stockMovements),
}));

export const roastBatchesRelations = relations(roastBatches, ({ one }) => ({
  product: one(products, { fields: [roastBatches.productId], references: [products.id] }),
  user: one(users, { fields: [roastBatches.userId], references: [users.id] }),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  cashier: one(users, { fields: [sales.userId], references: [users.id] }),
  items: many(saleItems),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, { fields: [saleItems.saleId], references: [sales.id] }),
  product: one(products, { fields: [saleItems.productId], references: [products.id] }),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  product: one(products, { fields: [stockMovements.productId], references: [products.id] }),
  user: one(users, { fields: [stockMovements.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type RoastBatch = typeof roastBatches.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type SaleItem = typeof saleItems.$inferSelect;
export type StockMovement = typeof stockMovements.$inferSelect;
export type RoastLevel = (typeof ROAST_LEVELS)[number];
