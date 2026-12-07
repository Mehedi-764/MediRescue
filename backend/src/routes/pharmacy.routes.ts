import { Router } from "express";
import {registerPharmacy, getMyPharmacies,} from "../controllers/pharmacy.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requirePharmacyRole } from "../middleware/role.middleware";
import {
  registerPharmacy,
  getMyPharmacies,
  getAllPharmacies,
} from "../controllers/pharmacy.controller";

const router = Router();

// Register a pharmacy
router.get("/", authenticate, getAllPharmacies);
router.get("/my-pharmacies", authenticate, getMyPharmacies);
router.post("/register", authenticate, registerPharmacy);

// Test pharmacy owner access
router.get(
  "/:pharmacyId/owner-check",
  authenticate,
  requirePharmacyRole("OWNER"),
  (req, res) => {
    res.json({
      success: true,
      message: "Owner access granted!",
    });
  }
);

export default router;
