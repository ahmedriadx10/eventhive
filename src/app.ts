import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import authRouter from "./modules/auth/auth.route";
import eventsRouter from "./modules/events/events.route";
import bookingsRouter from "./modules/bookings/bookings.route";
import { AppError } from "./utils/AppError";
import globalErrorHandlerMiddleware from "./middleware/globalErrorHandlerMiddleware";

const app = express();

app.use(express.json());
app.use(express.urlencoded());

// auth Router
app.use("/api/v1/auth", authRouter);

// events Router
app.use("/api/v1/events", eventsRouter);

//bookings Router
app.use("/api/v1/bookings", bookingsRouter);

app.get("/", (req, res) => {
  res.send("Hello world");
});

app.use((req: Request, res: Response, next: NextFunction) => {
  const notFoundError = new AppError(`Not Found - ${req.originalUrl}`, 404);

  next(notFoundError);
});

//global error handle middleware

app.use(globalErrorHandlerMiddleware);

export default app;
