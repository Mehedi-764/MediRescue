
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
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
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

app.listen(PORT, () => {
  console.log(`MediRescue API running at http://localhost:${PORT}`);
});
