
import { Router } from "express";
import {
  createMedicine,
  getMedicines,
  getMedicineById,
  updateMedicine,
  deleteMedicine,
} from "../controllers/medicine.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

// All medicine routes require authentication
router.use(authenticate);

router.post("/", createMedicine);
router.get("/", getMedicines);
router.get("/:id", getMedicineById);
router.put("/:id", updateMedicine);
router.delete("/:id", deleteMedicine);

export default router;
