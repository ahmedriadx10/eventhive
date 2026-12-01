import { Router } from "express";
import { bookingControllers } from "./bookings.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { USER_ROLES } from "../../types/application.types";

const bookingsRouter=Router()

bookingsRouter.post('/',authMiddleware.verifyToken,authMiddleware.verifyRole(USER_ROLES.attendee,USER_ROLES.organizer),bookingControllers.bookEventTicket)


export default bookingsRouter