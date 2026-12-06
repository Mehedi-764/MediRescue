
import { Router } from "express";
import {
  createBatch,
  getInventoryBatches,
  updateBatch,
} from "../controllers/batch.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireSelectedPharmacy } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate);

router.post("/", requireSelectedPharmacy(), createBatch);

router.get(
  "/inventory/:inventoryId",
  requireSelectedPharmacy(),
  getInventoryBatches
);

router.put("/:id", requireSelectedPharmacy(), updateBatch);

export default router;
