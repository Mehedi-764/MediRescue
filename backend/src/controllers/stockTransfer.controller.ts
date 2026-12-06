import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { z } from "zod";
import { prisma } from "../config/prisma";

const transferSchema = z.object({
  sourcePharmacyId: z.string().min(1),
  destinationPharmacyId: z.string().min(1),
  medicineId: z.string().min(1),
  sourceBatchId: z.string().min(1),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

export const createTransferRequest = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const parsed = transferSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid transfer data",
        errors: parsed.error.flatten(),
      });
    }

    const {
      sourcePharmacyId,
      destinationPharmacyId,
      medicineId,
      sourceBatchId,
      quantity,
      notes,
    } = parsed.data;

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== destinationPharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Please select the destination pharmacy before creating a transfer request",
      });
    }

    const userId = req.user!.userId;

    if (sourcePharmacyId === destinationPharmacyId) {
      return res.status(400).json({
        success: false,
        message: "Source and destination pharmacies must be different",
      });
    }

    // User must belong to the destination pharmacy
    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId,
          pharmacyId: destinationPharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of the destination pharmacy",
      });
    }

    // Check that the source batch belongs to shared inventory
    const batch = await prisma.medicineBatch.findFirst({
      where: {
        id: sourceBatchId,
        inventory: {
          pharmacyId: sourcePharmacyId,
          medicineId,
          isShared: true,
        },
      },
      include: {
        inventory: true,
      },
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Shared medicine batch not found",
      });
    }

    if (batch.expiryDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Cannot request an expired batch",
      });
    }

    if (batch.quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient available stock",
      });
    }

    const transfer = await prisma.stockTransfer.create({
      data: {
        sourcePharmacyId,
        destinationPharmacyId,
        medicineId,
        sourceBatchId,
        quantity,
        notes,
      },
      include: {
        medicine: true,
        sourcePharmacy: true,
        destinationPharmacy: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Stock transfer request created successfully",
      data: transfer,
    });
  } catch (error) {
    console.error("Transfer request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create transfer request",
    });
  }
};

// APPROVE TRANSFER
export const approveTransfer = async (req: AuthRequest, res: Response) => {
  try {
    const transferId = String(req.params.id);
    const userId = req.user!.userId;

    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
    });

    if (!transfer) {
      return res.status(404).json({ success: false, message: "Transfer not found" });
    }

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== transfer.sourcePharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Please select the source pharmacy to approve this transfer",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId,
          pharmacyId: transfer.sourcePharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const stock = await tx.medicineBatch.updateMany({
        where: {
          id: transfer.sourceBatchId,
          quantity: { gte: transfer.quantity },
          expiryDate: { gt: new Date() },
        },
        data: { quantity: { decrement: transfer.quantity } },
      });

      if (stock.count === 0) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      const updated = await tx.stockTransfer.updateMany({
        where: { id: transferId, status: "PENDING" },
        data: { status: "APPROVED", approvedAt: new Date() },
      });

      if (updated.count === 0) {
        throw new Error("INVALID_STATUS");
      }

      return tx.stockTransfer.findUnique({ where: { id: transferId } });
    });

    return res.json({
      success: true,
      message: "Transfer approved and stock reserved",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") {
      return res.status(400).json({ success: false, message: "Insufficient available stock" });
    }
    if (error instanceof Error && error.message === "INVALID_STATUS") {
      return res.status(400).json({ success: false, message: "Transfer is no longer pending" });
    }

    console.error(error);
    return res.status(500).json({ success: false, message: "Approval failed" });
  }
};

// REJECT TRANSFER
export const rejectTransfer = async (req: AuthRequest, res: Response) => {
  try {
    const transferId = String(req.params.id);
    const userId = req.user!.userId;

    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
    });

    if (!transfer) {
      return res.status(404).json({ success: false, message: "Transfer not found" });
    }

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== transfer.sourcePharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Please select the source pharmacy to reject this transfer",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId,
          pharmacyId: transfer.sourcePharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const updated = await prisma.stockTransfer.updateMany({
      where: { id: transferId, status: "PENDING" },
      data: { status: "REJECTED" },
    });

    if (updated.count === 0) {
      return res.status(400).json({ success: false, message: "Only pending transfers can be rejected" });
    }

    return res.json({ success: true, message: "Transfer rejected" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Rejection failed" });
  }
};

// DISPATCH TRANSFER
export const dispatchTransfer = async (req: AuthRequest, res: Response) => {
  try {
    const transferId = String(req.params.id);
    const userId = req.user!.userId;

    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
    });

    if (!transfer) {
      return res.status(404).json({ success: false, message: "Transfer not found" });
    }

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== transfer.sourcePharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Please select the source pharmacy to dispatch this transfer",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId,
          pharmacyId: transfer.sourcePharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const updated = await prisma.stockTransfer.updateMany({
      where: { id: transferId, status: "APPROVED" },
      data: { status: "DISPATCHED", dispatchedAt: new Date() },
    });

    if (updated.count === 0) {
      return res.status(400).json({ success: false, message: "Only approved transfers can be dispatched" });
    }

    return res.json({ success: true, message: "Transfer dispatched" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Dispatch failed" });
  }
};

// RECEIVE TRANSFER
export const receiveTransfer = async (req: AuthRequest, res: Response) => {
  try {
    const transferId = String(req.params.id);
    const userId = req.user!.userId;

    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
      include: { sourceBatch: true },
    });

    if (!transfer) {
      return res.status(404).json({ success: false, message: "Transfer not found" });
    }

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== transfer.destinationPharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Please select the destination pharmacy to receive this transfer",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId,
          pharmacyId: transfer.destinationPharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.stockTransfer.updateMany({
        where: { id: transferId, status: "DISPATCHED" },
        data: { status: "RECEIVED", receivedAt: new Date() },
      });

      if (updated.count === 0) {
        throw new Error("INVALID_STATUS");
      }

      const inventory = await tx.inventory.upsert({
        where: {
          pharmacyId_medicineId: {
            pharmacyId: transfer.destinationPharmacyId,
            medicineId: transfer.medicineId,
          },
        },
        create: {
          pharmacyId: transfer.destinationPharmacyId,
          medicineId: transfer.medicineId,
          reorderLevel: 10,
          isShared: false,
        },
        update: {},
      });

      const sourceBatch = transfer.sourceBatch;

      const receivedBatch = await tx.medicineBatch.upsert({
        where: {
          inventoryId_batchNumber: {
            inventoryId: inventory.id,
            batchNumber: sourceBatch.batchNumber,
          },
        },
        create: {
          inventoryId: inventory.id,
          batchNumber: sourceBatch.batchNumber,
          expiryDate: sourceBatch.expiryDate,
          quantity: transfer.quantity,
          purchasePrice: sourceBatch.purchasePrice,
          sellingPrice: sourceBatch.sellingPrice,
        },
        update: {
          quantity: { increment: transfer.quantity },
        },
      });

      return { inventory, receivedBatch };
    });

    return res.json({
      success: true,
      message: "Transfer received and destination stock updated",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATUS") {
      return res.status(400).json({ success: false, message: "Only dispatched transfers can be received" });
    }

    console.error(error);
    return res.status(500).json({ success: false, message: "Receiving transfer failed" });
  }
};

export const getTransfers = async (req: AuthRequest, res: Response) => {
  try {
    const pharmacyId = String(req.params.pharmacyId);
    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== pharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Selected pharmacy does not match the requested pharmacy",
      });
    }
    const userId = req.user!.userId;

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: { userId, pharmacyId },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this pharmacy",
      });
    }

    const transfers = await prisma.stockTransfer.findMany({
      where: {
        OR: [
          { sourcePharmacyId: pharmacyId },
          { destinationPharmacyId: pharmacyId },
        ],
      },
      include: {
        sourcePharmacy: true,
        destinationPharmacy: true,
        medicine: true,
        sourceBatch: true,
      },
      orderBy: { requestedAt: "desc" },
    });

    return res.json({
      success: true,
      count: transfers.length,
      data: transfers,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch transfers",
    });
  }
};

export const getSharedStock = async (req: AuthRequest, res: Response) => {
  try {
    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please select a pharmacy first",
      });
    }

    const userId = req.user!.userId;

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId,
          pharmacyId: selectedPharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this pharmacy",
      });
    }

    const inventories = await prisma.inventory.findMany({
      where: {
        isShared: true,
        pharmacyId: { not: selectedPharmacyId },
      },
      include: {
        pharmacy: true,
        medicine: true,
        batches: {
          where: {
            quantity: { gt: 0 },
            expiryDate: { gt: new Date() },
          },
          orderBy: { expiryDate: "asc" },
        },
      },
    });

    const data = inventories.flatMap((inventory) =>
      inventory.batches.map((batch) => ({
        sourcePharmacyId: inventory.pharmacyId,
        pharmacy: inventory.pharmacy,
        medicineId: inventory.medicineId,
        medicine: inventory.medicine,
        sourceBatchId: batch.id,
        batchNumber: batch.batchNumber,
        expiryDate: batch.expiryDate,
        available: batch.quantity,
        sellingPrice: batch.sellingPrice,
      }))
    );

    return res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Shared stock error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch shared stock",
    });
  }
};