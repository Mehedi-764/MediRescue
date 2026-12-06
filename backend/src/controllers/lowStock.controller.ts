import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { prisma } from "../config/prisma";

// GET LOW STOCK ALERTS
export const getLowStockAlerts = async (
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

    // Verify pharmacy membership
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

    // Fetch pharmacy inventory with batches
    const inventory = await prisma.inventory.findMany({
      where: { pharmacyId },
      include: {
        medicine: true,
        batches: true,
      },
    });

    // Calculate stock and identify low-stock medicines
    const alerts = inventory
      .map((item) => {
        const totalStock = item.batches
          .filter((batch) => batch.expiryDate > new Date())
          .reduce((total, batch) => total + batch.quantity, 0);

        const expiredStock = item.batches
          .filter((batch) => batch.expiryDate <= new Date())
          .reduce((total, batch) => total + batch.quantity, 0);

        const isOutOfStock = totalStock <= 0;
        const isLowStock = totalStock <= item.reorderLevel;

        return {
          inventoryId: item.id,
          medicineId: item.medicineId,
          medicineName: item.medicine.name,
          genericName: item.medicine.genericName,
          totalStock,
          expiredStock,
          reorderLevel: item.reorderLevel,
          restockQuantity: Math.max(
            item.reorderLevel * 2 - totalStock,
            0
          ),
          isOutOfStock,
          isLowStock,
        };
      })
      .filter((item) => item.isLowStock);

    const outOfStockCount = alerts.filter(
      (item) => item.isOutOfStock
    ).length;

    return res.status(200).json({
      success: true,
      pharmacyId,
      summary: {
        totalLowStockMedicines: alerts.length,
        outOfStockMedicines: outOfStockCount,
        restockRequired: alerts.reduce(
          (total, item) => total + item.restockQuantity,
          0
        ),
      },
      data: alerts,
    });
  } catch (error) {
    console.error("Low stock alert error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate low stock alerts",
    });
  }
};
