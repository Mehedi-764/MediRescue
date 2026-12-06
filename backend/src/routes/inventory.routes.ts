
import { Router } from "express";
import {
  createInventory,
  getPharmacyInventory,
  updateInventory,
} from "../controllers/inventory.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireSelectedPharmacy } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate);

router.post("/", requireSelectedPharmacy(), createInventory);

router.get(
  "/pharmacy/:pharmacyId",
  requireSelectedPharmacy(),
  getPharmacyInventory
);

router.put("/:id", requireSelectedPharmacy(), updateInventory);

export default router;
