
import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth.middleware";

const pharmacySchema = z.object({
  name: z.string().min(2),
  licenseNumber: z.string().min(3),
  address: z.string().min(5),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("")),
});

// REGISTER PHARMACY
export const registerPharmacy = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const result = pharmacySchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid pharmacy information",
        errors: result.error.flatten(),
      });
    }

    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { name, licenseNumber, address, phone, email } = result.data;

    const pharmacy = await prisma.$transaction(async (tx) => {
      return tx.pharmacy.create({
        data: {
          name,
          licenseNumber,
          address,
          phone,
          email: email || null,

          members: {
            create: {
              userId: req.user!.userId,
              role: "OWNER",
            },
          },
        },
        include: {
          members: {
            select: {
              id: true,
              userId: true,
              role: true,
            },
          },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message:
        "Pharmacy registered successfully. Verification is pending.",
      data: pharmacy,
    });
  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "This pharmacy license number is already registered",
      });
    }

    console.error("Pharmacy registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GET MY PHARMACIES
export const getMyPharmacies = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const memberships = await prisma.pharmacyMember.findMany({
      where: {
        userId: req.user.userId,
      },
      include: {
        pharmacy: {
          select: {
            id: true,
            name: true,
            licenseNumber: true,
            address: true,
            phone: true,
            email: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: {
        pharmacy: {
          name: "asc",
        },
      },
    });

    const data = memberships.map((membership) => ({
      ...membership.pharmacy,
      role: membership.role,
      membershipId: membership.id,
    }));

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Fetch pharmacies error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GET ALL PHARMACIES - SUPER ADMIN ONLY
export const getAllPharmacies = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Verify global SUPER_ADMIN permission.
    const adminUser = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        globalRole: true,
        status: true,
      },
    });

    if (
      !adminUser ||
      adminUser.globalRole !== "SUPER_ADMIN" ||
      adminUser.status !== "ACTIVE"
    ) {
      return res.status(403).json({
        success: false,
        message: "Super admin access required",
      });
    }

    // Fetch the complete pharmacy network.
    const pharmacies = await prisma.pharmacy.findMany({
      include: {
        members: {
          where: {
            role: "OWNER",
          },
          include: {
            user: {
              select: {
                fullName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const data = pharmacies.map((pharmacy) => {
      const owner = pharmacy.members[0]?.user;

      return {
        id: pharmacy.id,
        name: pharmacy.name,
        owner: owner?.fullName || "Not assigned",
        email: pharmacy.email || owner?.email || "",
        phone: pharmacy.phone,
        address: pharmacy.address,
        members: pharmacy._count.members,
        status: pharmacy.verificationStatus,
        joined: pharmacy.createdAt,
        licenseNumber: pharmacy.licenseNumber,
      };
    });

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Fetch all pharmacies error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
