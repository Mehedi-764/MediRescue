
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { z } from "zod";
import { prisma } from "../config/prisma";

// Batch validation
const batchSchema = z.object({
  inventoryId: z.string().uuid(),
  batchNumber: z.string().min(1, "Batch number is required"),
  expiryDate: z.coerce.date(),
  quantity: z.number().int().min(0),
  purchasePrice: z.number().positive(),
  sellingPrice: z.number().positive(),
});

// CREATE BATCH
export const createBatch = async (req: AuthRequest, res: Response) => {
  try {
    const validation = batchSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const {
      inventoryId,
      batchNumber,
      expiryDate,
      quantity,
      purchasePrice,
      sellingPrice,
    } = validation.data;

    if (expiryDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be in the future",
      });
    }

    const inventory = await prisma.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: "Inventory not found",
      });
    }



    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" || selectedPharmacyId !== inventory.pharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Inventory does not belong to selected pharmacy",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId: req.user!.userId,
          pharmacyId: inventory.pharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not belong to this pharmacy",
      });
    }

    const batch = await prisma.medicineBatch.create({
      data: {
        inventoryId,
        batchNumber,
        expiryDate,
        quantity,
        purchasePrice,
        sellingPrice,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Medicine batch created successfully",
      data: batch,
    });
  } catch (error) {
    console.error("Create batch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create batch",
    });
  }
};

// GET BATCHES BY INVENTORY
export const getInventoryBatches = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const inventoryId = String(req.params.inventoryId);

    const inventory = await prisma.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: "Inventory not found",
      });
    }

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== inventory.pharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Inventory does not belong to selected pharmacy",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId: req.user!.userId,
          pharmacyId: inventory.pharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not belong to this pharmacy",
      });
    }

    const batches = await prisma.medicineBatch.findMany({
      where: { inventoryId },
      orderBy: { expiryDate: "asc" },
    });

    const totalQuantity = batches.reduce(
      (total, batch) => total + batch.quantity,
      0
    );

    return res.status(200).json({
      success: true,
      count: batches.length,
      totalQuantity,
      data: batches,
    });
  } catch (error) {
    console.error("Get batches error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch batches",
    });
  }
};

// UPDATE BATCH
export const updateBatch = async (req: AuthRequest, res: Response) => {
  try {
    const batchId = String(req.params.id);

    const validation = z.object({
      batchNumber: z.string().min(1).optional(),
      expiryDate: z.coerce.date().optional(),
      quantity: z.number().int().min(0).optional(),
      purchasePrice: z.number().positive().optional(),
      sellingPrice: z.number().positive().optional(),
    }).safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    if (
      validation.data.expiryDate &&
      validation.data.expiryDate <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be in the future",
      });
    }

    const existingBatch = await prisma.medicineBatch.findUnique({
      where: { id: batchId },
      include: { inventory: true },
    });

    if (!existingBatch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== existingBatch.inventory.pharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Batch does not belong to selected pharmacy",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId: req.user!.userId,
          pharmacyId: existingBatch.inventory.pharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not belong to this pharmacy",
      });
    }

    const updatedBatch = await prisma.medicineBatch.update({
      where: { id: batchId },
      data: validation.data,
    });

    return res.status(200).json({
      success: true,
      message: "Batch updated successfully",
      data: updatedBatch,
    });
  } catch (error) {
    console.error("Update batch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update batch",
    });
  }
};
