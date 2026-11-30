import express from "express";
import authRouter from "./modules/auth/auth.route";
import eventsRouter from "./modules/events/events.route";
import bookingsRouter from "./modules/bookings/bookings.route";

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


export default app;
