import type { Request, Response } from "express";
import { bookingsService } from "./bookings.service";
import type { JwtPayload } from "jsonwebtoken";

const bookEventTicket = async (req: Request, res: Response) => {
  try {
    const result = await bookingsService.insertBookintIntoDB(
      req.user as JwtPayload,
      req.body,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
const getUserBookings = async (req: Request, res: Response) => {
  try {

const user=req.user as JwtPayload

    const result = await bookingsService.retriveBookingsFromDB(user.id);
    res
      .status(200)
      .json({
        success: true,
        message: "Bookings retrieved successfully",
        data: result,
      });
  } catch (error: any) {
    // console.log(error)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
const cancelBooking = async (req: Request, res: Response) => {


  try {
    const user=req.user as JwtPayload
    const {id}=req.params
    const result=await bookingsService.updateBookingIntoDB(id as string,user.id)

    res.status(200).json({success:true,message:"Booking cancelled successfully",data:result})


  } catch (error:any) {
        console.log(error)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
      errors:error.errors
    });
  }

};

export const bookingControllers = {
  bookEventTicket,
  getUserBookings,
  cancelBooking,
};
