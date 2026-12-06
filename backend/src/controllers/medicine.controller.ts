
import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";

// Medicine validation schema
const medicineSchema = z.object({
  name: z.string().min(2, "Medicine name is required"),
  genericName: z.string().min(2, "Generic name is required"),
  brandName: z.string().optional(),
  strength: z.string().min(1, "Strength is required"),
  dosageForm: z.string().min(1, "Dosage form is required"),
  category: z.string().min(1, "Category is required"),
  manufacturer: z.string().min(2, "Manufacturer is required"),
  description: z.string().optional(),
});

// CREATE MEDICINE
export const createMedicine = async (req: Request, res: Response) => {
  try {
    const validation = medicineSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const medicine = await prisma.medicine.create({
      data: validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Medicine created successfully",
      data: medicine,
    });
  } catch (error) {
    console.error("Create medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create medicine",
    });
  }
};

// GET ALL MEDICINES
export const getMedicines = async (_req: Request, res: Response) => {
  try {
    const medicines = await prisma.medicine.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      count: medicines.length,
      data: medicines,
    });
  } catch (error) {
    console.error("Get medicines error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch medicines",
    });
  }
};

// GET SINGLE MEDICINE
export const getMedicineById = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const medicine = await prisma.medicine.findUnique({
      where: { id },
    });

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: medicine,
    });
  } catch (error) {
    console.error("Get medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch medicine",
    });
  }
};

// UPDATE MEDICINE
export const updateMedicine = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const validation = medicineSchema.partial().safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const existingMedicine = await prisma.medicine.findUnique({
      where: { id },
    });

    if (!existingMedicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    const medicine = await prisma.medicine.update({
      where: { id },
      data: validation.data,
    });

    return res.status(200).json({
      success: true,
      message: "Medicine updated successfully",
      data: medicine,
    });
  } catch (error) {
    console.error("Update medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update medicine",
    });
  }
};

// SOFT DELETE MEDICINE
export const deleteMedicine = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existingMedicine = await prisma.medicine.findUnique({
      where: { id },
    });

    if (!existingMedicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    const medicine = await prisma.medicine.update({
      where: { id },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: "Medicine deactivated successfully",
      data: medicine,
    });
  } catch (error) {
    console.error("Delete medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate medicine",
    });
  }
};
