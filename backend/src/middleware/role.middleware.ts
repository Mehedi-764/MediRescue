import { Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { AuthRequest } from "./auth.middleware";
import { UserRole } from "@prisma/client";

export const requirePharmacyRole = (...allowedRoles: UserRole[]) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const userId = req.user?.userId;
      const pharmacyId = String(req.params.pharmacyId);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
       }

if (!pharmacyId || pharmacyId === "undefined") {
  return res.status(400).json({
    success: false,
    message: "Pharmacy ID is required",
  });
}

      const membership = await prisma.pharmacyMember.findUnique({
        where: {
          userId_pharmacyId: {
            userId,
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

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to perform this action",
        });
      }

      next();
    } catch (error) {
      console.error("Role verification error:", error);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  };
};


export const requireSelectedPharmacy = (...allowedRoles: UserRole[]) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const userId = req.user?.userId;
      const pharmacyId = req.headers["x-pharmacy-id"];

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      if (typeof pharmacyId !== "string" || !pharmacyId.trim()) {
        return res.status(400).json({
          success: false,
          message: "Selected pharmacy ID is required",
        });
      }

      const membership = await prisma.pharmacyMember.findUnique({
        where: {
          userId_pharmacyId: {
            userId,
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

      if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(membership.role)
      ) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to access this pharmacy",
        });
      }

      next();
    } catch (error) {
      console.error("Selected pharmacy verification error:", error);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  };
};
