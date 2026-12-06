
import { Router } from "express";
import {
  register,
  login,
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);

router.get("/me", authenticate, getMyProfile);
router.put("/me", authenticate, updateMyProfile);
router.patch("/change-password", authenticate, changeMyPassword);

export default router;