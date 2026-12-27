import express from "express";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
export const app = express();
const publicDirectory = fileURLToPath(new URL("../public", import.meta.url));
app.use(express.json({ limit: "1mb" }));
if (process.env.STOCKROOM_READ_ONLY === "true") {
  app.use((req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    return res.status(403).json({ error: "Performance database is read-only" });
  });
}
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/reports", reportRoutes);
app.use(express.static(publicDirectory));
app.get("*", (req, res, next) => {
  if (
    req.path === "/api" ||
    req.path.startsWith("/api/") ||
    req.path === "/health"
  ) {
    return next();
  }
  return res.sendFile(path.join(publicDirectory, "index.html"), (error) => {
    if (error) next();
  });
});
app.use(notFound);
app.use(errorHandler);
