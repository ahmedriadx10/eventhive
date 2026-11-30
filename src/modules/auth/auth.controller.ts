import type { Request, Response } from "express";
import { authService } from "./auth.service";

const registerUser = async (req: Request, res: Response) => {
  try {
    const payload = await authService.insertUserIntoDB(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: payload,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const loginUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.retriveUserFromDB(req.body);

    res
      .status(200)
      .json({ success: true, message: "Login successful", data: result });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

export const authController = { registerUser, loginUser };
