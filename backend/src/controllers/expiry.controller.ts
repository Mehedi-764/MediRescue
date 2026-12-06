import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { prisma } from "../config/prisma";

// GET EXPIRY REPORT
export const getExpiryReport = async (req: AuthRequest, res: Response) => {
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const date30 = new Date(today);
    date30.setDate(date30.getDate() + 30);

    const date60 = new Date(today);
    date60.setDate(date60.getDate() + 60);

    const date90 = new Date(today);
    date90.setDate(date90.getDate() + 90);

    // Fetch all batches belonging to this pharmacy
    const batches = await prisma.medicineBatch.findMany({
      where: {
        inventory: { pharmacyId },
      },
      include: {
        inventory: {
          include: {
            medicine: true,
          },
        },
      },
      orderBy: {
        expiryDate: "asc",
      },
    });

    const expired = batches.filter(
      (batch) => batch.expiryDate < today && batch.quantity > 0
    );

    const expiring30 = batches.filter(
      (batch) =>
        batch.expiryDate >= today &&
        batch.expiryDate <= date30 &&
        batch.quantity > 0
    );

    const expiring60 = batches.filter(
      (batch) =>
        batch.expiryDate > date30 &&
        batch.expiryDate <= date60 &&
        batch.quantity > 0
    );

    const expiring90 = batches.filter(
      (batch) =>
        batch.expiryDate > date60 &&
        batch.expiryDate <= date90 &&
        batch.quantity > 0
    );

    // Calculate potential stock wastage using purchase price
    const calculateWastage = (items: typeof batches) =>
      items.reduce(
        (total, batch) =>
          total + Number(batch.purchasePrice) * batch.quantity,
        0
      );

    return res.status(200).json({
      success: true,
      pharmacyId,
      summary: {
        expiredBatches: expired.length,
        expiringWithin30Days: expiring30.length,
        expiringWithin60Days: expiring60.length,
        expiringWithin90Days: expiring90.length,
        expiredStockValue: calculateWastage(expired),
        potentialWastage30Days: calculateWastage(expiring30),
        potentialWastage60Days: calculateWastage([
          ...expiring30,
          ...expiring60,
        ]),
        potentialWastage90Days: calculateWastage([
          ...expiring30,
          ...expiring60,
          ...expiring90,
        ]),
      },
      data: {
        expired,
        expiring30,
        expiring60,
        expiring90,
      },
    });
  } catch (error) {
    console.error("Expiry report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate expiry report",
    });
  }
};
