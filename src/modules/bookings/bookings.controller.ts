import type { Request, Response } from "express";
import { bookingsService } from "./bookings.service";
import type { JwtPayload } from "jsonwebtoken";

const bookEventTicket = async (req: Request, res: Response) => {
  try {
    const result = await bookingsService.insertBookintIntoDB(req.user as JwtPayload, req.body);

    res
      .status(201)
      .json({
        success: true,
        message: "Tickets booked successfully",
        data: result,
      });
  } catch (error: any) {
    res
      .status(error.statusCode || 500)
      .json({
        success: false,
        message: error.message || "Internal server error",
      });
  }
};
const getUserBookings = async (req: Request, res: Response) => {};
const cancelBooking = async (req: Request, res: Response) => {};

export const bookingControllers = {
  bookEventTicket,
  getUserBookings,
  cancelBooking,
};
