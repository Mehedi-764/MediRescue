
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.routes";
import pharmacyRoutes from "./routes/pharmacy.routes";
import medicineRoutes from "./routes/medicine.routes";
import inventoryRoutes from "./routes/inventory.routes";
import batchRoutes from "./routes/batch.routes";
import expiryRoutes from "./routes/expiry.routes";
import lowStockRoutes from "./routes/lowStock.routes";
import salesPurchaseRoutes from "./routes/salesPurchase.routes";
import stockTransferRoutes from "./routes/stockTransfer.routes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to MediRescue API",
    version: "1.0.0",
  });
});

app.get("/api/v1/health", (_req, res) => {
  res.json({
    success: true,
    status: "Healthy",
    service: "MediRescue Backend",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/pharmacies", pharmacyRoutes);
app.use("/api/v1/medicines", medicineRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/batches", batchRoutes);
app.use("/api/v1/expiry", expiryRoutes);
app.use("/api/v1/low-stock", lowStockRoutes);
app.use("/api/v1/sales-purchases", salesPurchaseRoutes);
app.use("/api/v1/transfers", stockTransferRoutes);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MediRescue API running on port ${PORT}`);
});
