import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { eventControllers } from "./events.controller";
import { USER_ROLES } from "../../types/application.types";

const eventsRouter = Router();

eventsRouter.get("/", eventControllers.getAllEvent);
eventsRouter.get('/:id',eventControllers.getSingleEventById)
eventsRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRole(USER_ROLES.organizer),
  eventControllers.createEvent,
);
eventsRouter.patch('/:id',authMiddleware.verifyToken,authMiddleware.verifyRole(USER_ROLES.organizer),eventControllers.updateSingleEvent)
eventsRouter.delete('/:id',authMiddleware.verifyToken,authMiddleware.verifyRole(USER_ROLES.organizer),eventControllers.deleteEvent)


export default eventsRouter;
