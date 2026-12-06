import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { z } from "zod";
import { prisma } from "../config/prisma";

const transactionSchema = z.object({
  pharmacyId: z.string().min(1),
  medicineId: z.string().min(1),
  batchId: z.string().optional(),
  type: z.enum(["SALE", "PURCHASE"]),
  quantity: z.number().int().positive(),
  unitPrice: z.number().positive(),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

export const createTransaction = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const parsed = transactionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction data",
        errors: parsed.error.flatten(),
      });
    }

    const {
      pharmacyId,
      medicineId,
      batchId,
      type,
      quantity,
      unitPrice,
      referenceNumber,
      notes,
    } = parsed.data;

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== pharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Selected pharmacy does not match the transaction pharmacy",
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

    const inventory = await prisma.inventory.findUnique({
      where: {
        pharmacyId_medicineId: { pharmacyId, medicineId },
      },
    });

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: "Medicine inventory not found",
      });
    }

    if (!batchId) {
      return res.status(400).json({
        success: false,
        message: "A batch ID is required",
      });
    }

    const batch = await prisma.medicineBatch.findFirst({
      where: {
        id: batchId,
        inventoryId: inventory.id,
      },
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    if (type === "SALE" && batch.expiryDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Cannot sell an expired batch",
      });
    }

    if (type === "SALE" && batch.quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient batch stock",
      });
    }

    const totalAmount = quantity * unitPrice;

    const transaction = await prisma.$transaction(async (tx) => {
      const stockUpdate = await tx.medicineBatch.updateMany({
        where: {
          id: batchId,
          ...(type === "SALE" ? { quantity: { gte: quantity } } : {}),
        },
        data: {
          quantity: {
            [type === "SALE" ? "decrement" : "increment"]: quantity,
          },
        },
      });

      if (stockUpdate.count === 0) {
        throw new Error("STOCK_UPDATE_FAILED");
      }

      return tx.salesPurchase.create({
        data: {
          pharmacyId,
          medicineId,
          batchId,
          type,
          quantity,
          unitPrice,
          totalAmount,
          referenceNumber,
          notes,
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: `${type} recorded successfully`,
      data: transaction,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_UPDATE_FAILED") {
      return res.status(400).json({
        success: false,
        message: "Stock update failed. Please check available quantity.",
      });
    }

    console.error("Transaction error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record transaction",
    });
  }
};

export const getTransactions = async (
  req: AuthRequest,
  res: Response
) => {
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

    const transactions = await prisma.salesPurchase.findMany({
      where: { pharmacyId },
      include: {
        medicine: true,
        batch: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    console.error("Transaction history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transaction history",
    });
  }
};