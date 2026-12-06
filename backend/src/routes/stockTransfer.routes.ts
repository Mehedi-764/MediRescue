import { Router } from "express";
import {
  createTransferRequest,
  approveTransfer,
  rejectTransfer,
  dispatchTransfer,
  receiveTransfer,
  getSharedStock,
  getTransfers,
} from "../controllers/stockTransfer.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

router.post("/", createTransferRequest);
router.get("/shared-stock", getSharedStock);
router.get("/pharmacy/:pharmacyId", getTransfers);
router.patch("/:id/approve", approveTransfer);
router.patch("/:id/reject", rejectTransfer);
router.patch("/:id/dispatch", dispatchTransfer);
router.patch("/:id/receive", receiveTransfer);

export default router;