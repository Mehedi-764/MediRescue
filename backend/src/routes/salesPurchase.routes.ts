import { Router } from "express";
import {
  createTransaction,
  getTransactions,
} from "../controllers/salesPurchase.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireSelectedPharmacy } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate);

router.post("/", requireSelectedPharmacy(), createTransaction);

router.get("/:pharmacyId", requireSelectedPharmacy(), getTransactions);

export default router;