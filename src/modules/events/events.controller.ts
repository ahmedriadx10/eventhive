import type { Request, Response, NextFunction } from "express";

const createEvent = (req: Request, res: Response) => {
  
  console.log('request user',req.user)

  res
    .status(201)
    .json({ success: true, message: "Event creation successfull", data: {} });
};

export const eventControllers = { createEvent };
