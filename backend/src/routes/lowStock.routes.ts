import { Router } from "express";
import { getLowStockAlerts } from "../controllers/lowStock.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireSelectedPharmacy } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate);

router.get("/:pharmacyId", requireSelectedPharmacy(), getLowStockAlerts);

export default router;