
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import type { TRoles } from "../types/application.types";
import pool from "../db";
const verifyToken =async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization)
      throw new AppError("Authorization token not found", 401);

    const token =
      authorization && authorization.includes("Bearer ")
        ? authorization.split(" ")[1]
        : authorization.trim();

    if (!token || token === "undefined") {
      throw new AppError("Authorization token not found", 401);
    }

    const decodedUser = jwt.verify(token, config.jwt_secret) as JwtPayload

    const queryResult=await pool.query(`SELECT id,name,email FROM users
      WHERE id=$1
      `,[decodedUser.id])

      if(!queryResult.rowCount){throw new AppError('User not found',404)}

   

    req.user = decodedUser;

    next();
  } catch (error: any) {
    res.status(error.statusCode || 401).json({
      success: false,
      message:
        error instanceof AppError
          ? error.message
          : "Invalid or expired authentication token.",
    });
  }
};

const verifyRole = (...roles: TRoles[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user as JwtPayload;

      if (roles.length && !roles.includes(user.role)) {
        throw new AppError("Unauthorized Access", 403);
      }

      next();
    } catch (error: any) {
      res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "Internal server error",
      });
    }
  };
};

export const authMiddleware = { verifyToken, verifyRole };
