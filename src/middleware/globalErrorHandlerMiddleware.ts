import type { Request, Response, NextFunction } from "express";

const globalErrorHandlerMiddleware = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error!";

  res.status(statusCode).json({ success: false, message });
};

export default globalErrorHandlerMiddleware