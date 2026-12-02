import type { Request, Response, NextFunction } from "express";
import { eventService } from "./events.service";
import type { JwtPayload } from "jsonwebtoken";

const createEvent = async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  try {
    const result = await eventService.insertEvnetIntoDB(user.id, req.body);

    res.status(201).json({
      success: true,
      message: "Event creation successfull",
      data: result,
    });
  } catch (error: any) {
    console.log(error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getAllEvent = async (req: Request, res: Response) => {
  try {
    const result = await eventService.retriveAllEvents();

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getSingleEventById = async (req: Request, res: Response) => {
  try {
    const result = await eventService.retriveSingleEvent(
      req.params.id as string,
    );

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const updateSingleEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = req.user as JwtPayload;

    const result = await eventService.updateEventIntoDB(
      user.id,
      id as string,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error: any) {
    // console.log("error from update handler", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const user = req.user as JwtPayload;
    const { id } = req.params;
    const result = await eventService.deleteEventFromDB(user.id, id as string);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: result,
    });
  } catch (error: any) {
    console.log("error from update handler", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

export const eventControllers = {
  createEvent,
  getAllEvent,
  getSingleEventById,
  updateSingleEvent,
  deleteEvent,
};
