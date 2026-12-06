import { Router } from "express";
import { getExpiryReport } from "../controllers/expiry.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireSelectedPharmacy } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate);

router.get("/:pharmacyId", requireSelectedPharmacy(), getExpiryReport);

export default router;