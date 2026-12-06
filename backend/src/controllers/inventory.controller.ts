
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { z } from "zod";
import { prisma } from "../config/prisma";

// Validation schema
const inventorySchema = z.object({
  pharmacyId: z.string().uuid(),
  medicineId: z.string().uuid(),
  reorderLevel: z.number().int().min(0).default(10),
  isShared: z.boolean().default(false),
});

// CREATE INVENTORY
export const createInventory = async (req: AuthRequest, res: Response) => {
  try {
    const validation = inventorySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const { pharmacyId, medicineId, reorderLevel, isShared } =
      validation.data;

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== pharmacyId

    ) {
      return res.status(403).json({
        success: false,
        message: "Selected pharmacy does not match inventory pharmacy",
      });
    }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId: req.user!.userId,
          pharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not belong to this pharmacy",
      });
    }

    const medicine = await prisma.medicine.findUnique({
      where: { id: medicineId },
    });

    if (!medicine || !medicine.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active medicine not found",
      });
    }

    const inventory = await prisma.inventory.create({
      data: {
        pharmacyId,
        medicineId,
        reorderLevel,
        isShared,
      },
      include: {
        medicine: true,
        pharmacy: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Inventory created successfully",
      data: inventory,
    });
  } catch (error) {
    console.error("Create inventory error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create inventory",
    });
  }
};

// GET PHARMACY INVENTORY
export const getPharmacyInventory = async (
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
          message: "Selected pharmacy does not match requested pharmacy",
        });
      }

    const membership = await prisma.pharmacyMember.findUnique({
      where: {
        userId_pharmacyId: {
          userId: req.user!.userId,
          pharmacyId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not belong to this pharmacy",
      });
    }

    const inventory = await prisma.inventory.findMany({
      where: { pharmacyId },
      include: {
        medicine: true,
        batches: {
          orderBy: { expiryDate: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const data = inventory.map((item) => ({
      ...item,
      totalQuantity: item.batches.reduce(
        (total, batch) => total + batch.quantity,
        0
      ),
    }));

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Get inventory error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory",
    });
  }
};

// UPDATE INVENTORY SETTINGS
export const updateInventory = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);

    const validation = z.object({
      reorderLevel: z.number().int().min(0).optional(),
      isShared: z.boolean().optional(),
    }).safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const inventory = await prisma.inventory.findUnique({
      where: { id },
    });

    const selectedPharmacyId = req.headers["x-pharmacy-id"];

    if (typeof selectedPharmacyId !== "string" ||selectedPharmacyId !== inventory?.pharmacyId
    ) {
      return res.status(403).json({
        success: false,
        message: "Inventory does not belong to selected pharmacy",
      });
    }

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: "Inventory not found",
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

    const updatedInventory = await prisma.inventory.update({
      where: { id },
      data: validation.data,
    });

    return res.status(200).json({
      success: true,
      message: "Inventory updated successfully",
      data: updatedInventory,
    });
  } catch (error) {
    console.error("Update inventory error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update inventory",
    });
  }
};
