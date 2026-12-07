
import { Router } from "express";

import {
  registerPharmacy,
  getMyPharmacies,
  getAllPharmacies,
} from "../controllers/pharmacy.controller";

import { authenticate } from "../middleware/auth.middleware";
import { requirePharmacyRole } from "../middleware/role.middleware";

const router = Router();

// Get all pharmacies — SUPER_ADMIN only
router.get("/", authenticate, getAllPharmacies);

// Get pharmacies belonging to the logged-in user
router.get("/my-pharmacies", authenticate, getMyPharmacies);

// Register a new pharmacy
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
