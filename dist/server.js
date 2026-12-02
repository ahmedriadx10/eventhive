
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/db/index.ts
import { Pool } from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expire: process.env.JWT_EXPIRES_IN
};
var config_default = config;

// src/db/index.ts
var pool = new Pool({ connectionString: config_default.connection_string });
var db_default = pool;

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(message, statusCode, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
};

// src/utils/jwtTokenHelper.ts
import jwt from "jsonwebtoken";
var generateAccessToken = (payload) => {
  try {
    const accessToken = jwt.sign(payload, config_default.jwt_secret, {
      expiresIn: "10d"
    });
    return accessToken;
  } catch (error) {
    throw new Error("Something went wrong");
  }
};
var jwtTokneHelper = { generateAccessToken };

// src/utils/passwordHelpers.ts
import bcrypt from "bcryptjs";
var hasPassword = async (plainPassword) => {
  try {
    return await bcrypt.hash(plainPassword, 10);
  } catch (error) {
    throw new Error("Something went wrong");
  }
};
var validatePassword = async (plainPassword, storedPassword) => {
  try {
    return await bcrypt.compare(plainPassword, storedPassword);
  } catch (error) {
    throw new Error("Something went wrong");
  }
};
var passwordHelpers = { hasPassword, validatePassword };

// src/modules/auth/auth.service.ts
var insertUserIntoDB = async (payload) => {
  if (!payload) {
    throw new AppError("Validation failed", 400, [
      { field: "name", message: "Name is required" },
      { field: "email", message: "Email is required" },
      { field: "password", message: "Password is required" }
    ]);
  }
  const { name, email, password, role } = payload;
  if (!name) {
    throw new AppError("Validation failed", 400, [
      { field: "name", message: "Name is required" }
    ]);
  }
  if (!email) {
    throw new AppError("Validation failed", 400, [
      { field: "email", message: "Email is required" }
    ]);
  }
  if (!password) {
    throw new AppError("Validation failed", 400, [
      { field: "password", message: "Password is required" }
    ]);
  }
  if (role) {
    if (role !== "attendee" && role !== "organizer") {
      throw new AppError("Role must be attendee or organizer", 400);
    }
  }
  const hashPassword = await passwordHelpers.hasPassword(password);
  const userExist = await db_default.query(
    `
  SELECT * FROM users
WHERE email=$1
  `,
    [email]
  );
  if (userExist.rowCount) {
    throw new AppError("Email already registered", 409);
  }
  const {
    rows: [{ password: userPassword, ...user }]
  } = await db_default.query(
    `
  INSERT INTO users(
  name,email,password,role
  )
  VALUES($1,$2,$3,COALESCE($4,'attendee')) RETURNING *
  `,
    [name, email, hashPassword, role]
  );
  return user;
};
var retriveUserFromDB = async (payload) => {
  if (!payload) {
    throw new AppError("Validation failed", 400, [
      { field: "email", message: "Email is required" },
      { field: "password", message: "Password is required" }
    ]);
  }
  const { email, password } = payload;
  if (!email) {
    throw new AppError("Validation failed", 400, [
      { field: "email", message: "Email is required" }
    ]);
  }
  if (!password) {
    throw new AppError("Validation failed", 400, [
      { field: "password", message: "Password is required" }
    ]);
  }
  const {
    rows: [userData]
  } = await db_default.query(`SELECT * FROM users WHERE email=$1`, [email]);
  if (!userData) {
    throw new AppError("Invalid email or password ", 401);
  }
  const { password: hasedPassword, created_at, updated_at, ...user } = userData;
  const validPassword = await passwordHelpers.validatePassword(
    password,
    hasedPassword
  );
  if (!validPassword) {
    throw new AppError("Invalid email or password ", 401);
  }
  const token = jwtTokneHelper.generateAccessToken({
    id: user.id,
    role: user.role
  });
  return { token, user };
};
var authService = { insertUserIntoDB, retriveUserFromDB };

// src/modules/auth/auth.controller.ts
var registerUser = async (req, res) => {
  try {
    const payload = await authService.insertUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: payload
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var loginUser = async (req, res) => {
  try {
    const result = await authService.retriveUserFromDB(req.body);
    res.status(200).json({ success: true, message: "Login successful", data: result });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var authController = { registerUser, loginUser };

// src/modules/auth/auth.route.ts
var authRouter = Router();
authRouter.post("/signup", authController.registerUser);
authRouter.post("/login", authController.loginUser);
var auth_route_default = authRouter;

// src/modules/events/events.route.ts
import { Router as Router2 } from "express";

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var verifyToken = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    if (!authorization)
      throw new AppError("Authorization token not found", 401);
    const token = authorization && authorization.includes("Bearer ") ? authorization.split(" ")[1] : authorization.trim();
    if (!token || token === "undefined") {
      throw new AppError("Authorization token not found", 401);
    }
    const decodedUser = jwt2.verify(token, config_default.jwt_secret);
    const queryResult = await db_default.query(`SELECT id,name,email FROM users
      WHERE id=$1
      `, [decodedUser.id]);
    if (!queryResult.rowCount) {
      throw new AppError("User not found", 404);
    }
    req.user = decodedUser;
    next();
  } catch (error) {
    res.status(error.statusCode || 401).json({
      success: false,
      message: error instanceof AppError ? error.message : "Invalid or expired authentication token."
    });
  }
};
var verifyRole = (...roles) => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (roles.length && !roles.includes(user.role)) {
        throw new AppError("Unauthorized Access", 403);
      }
      next();
    } catch (error) {
      res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "Internal server error"
      });
    }
  };
};
var authMiddleware = { verifyToken, verifyRole };

// src/modules/events/events.service.ts
var insertEvnetIntoDB = async (userId, eventPayload) => {
  if (!eventPayload) {
    throw new AppError("Validation failed", 400, [
      { field: "title", message: "title is required" },
      { field: "description", message: "description is required" },
      { field: "category", message: "category is required" },
      { field: "date", message: "date is required" },
      { field: "location", message: "location is required" },
      { field: "total_seats", message: "total_seats is required" },
      { field: "price", message: "price is required" }
    ]);
  }
  const { title, description, category, date, location, price, total_seats } = eventPayload;
  if (!title)
    throw new AppError("Validation failed", 400, [
      { field: "title", message: "title is required" }
    ]);
  if (!description)
    throw new AppError("Validation failed", 400, [
      { field: "description", message: "description is required" }
    ]);
  if (!category)
    throw new AppError("Validation failed", 400, [
      { field: "category", message: "category is required" }
    ]);
  if (!date)
    throw new AppError("Validation failed", 400, [
      { field: "date", message: "date is required" }
    ]);
  if (!location)
    throw new AppError("Validation failed", 400, [
      { field: "location", message: "location is required" }
    ]);
  if (total_seats === void 0 || total_seats === null)
    throw new AppError("Validation failed", 400, [
      { field: "total_seats", message: "total_seats is required" }
    ]);
  if (price === void 0 || price === null) {
    throw new AppError("Validation failed", 400, [
      { field: "price", message: "price is required" }
    ]);
  }
  if (isNaN(price) || price < 0)
    throw new AppError("Price must be 0 or greater", 400);
  if (isNaN(total_seats) || total_seats <= 0)
    throw new AppError("Total seats must be greater than 0", 400);
  const result = await db_default.query(
    ` 
  INSERT INTO events (title,description,category,date,location,total_seats,available_seats,price,organizer_id)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
  
  `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      total_seats,
      price,
      userId
    ]
  );
  return result.rows[0];
};
var retriveAllEvents = async () => {
  const result = await db_default.query(` 
  SELECT * FROM events
  ORDER BY created_at DESC
  `);
  return result.rows;
};
var retriveSingleEvent = async (reqParamsId) => {
  const id = parseInt(reqParamsId, 10);
  if (Number.isNaN(id))
    throw new AppError("Validation failed", 400, [
      { field: "id", message: "Invalid event id" }
    ]);
  const {
    rows: [event]
  } = await db_default.query(
    `
SELECT * FROM events 
WHERE id=$1    
    `,
    [id]
  );
  if (!event) {
    throw new AppError("Event not found", 404);
  }
  const {
    rows: [organizer]
  } = await db_default.query(
    `
  SELECT id,name,email FROM users 
  WHERE id=$1
  `,
    [event.organizer_id]
  );
  return { ...event, organizer };
};
var updateEventIntoDB = async (userId, eventId, eventPayload) => {
  const parseEventId = parseInt(eventId);
  if (Number.isNaN(parseEventId))
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "Invalid event id" }
    ]);
  if (!eventPayload || Object.keys(eventPayload).length === 0)
    throw new AppError("At least one update field required", 400);
  const { title, description, category, date, location, total_seats, price } = eventPayload;
  const {
    rows: [event]
  } = await db_default.query(
    `
  SELECT * FROM events 
  WHERE id=$1
  `,
    [eventId]
  );
  if (!event) throw new AppError("Event not found", 404);
  if (event.organizer_id !== userId)
    throw new AppError("Forbidden Access - not the owner", 403);
  const { rows: bookingsResult } = await db_default.query(
    `SELECT tickets_booked FROM bookings 
WHERE event_id=$1 
AND status = 'confirmed'
`,
    [eventId]
  );
  const totalBookedSeats = bookingsResult.length ? bookingsResult.reduce((acc, cur) => acc + cur.tickets_booked, 0) : 0;
  let sqlQuery = `
  UPDATE events 
  SET title=COALESCE($1,title),description=COALESCE($2,description),category=COALESCE($3,category),date=COALESCE($4,date),location=COALESCE($5,location),total_seats=COALESCE($6,total_seats),available_seats=COALESCE($7,available_seats),price=COALESCE($8,price),updated_at=NOW()
  WHERE id=$9 RETURNING *
  `;
  let sqlQueryParams = [
    title ?? null,
    description ?? null,
    category ?? null,
    date ?? null,
    location ?? null,
    null,
    // can send only null because if total_seats is not provided, we want to keep the existing value
    null,
    // can send only null
    price ?? null,
    eventId
  ];
  if (total_seats && Number.isInteger(total_seats) && total_seats > 0) {
    if (total_seats < totalBookedSeats)
      throw new AppError(
        "The new total is lower than the tickets already sold",
        400
      );
    const availableSeats = total_seats - totalBookedSeats;
    sqlQueryParams = [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      availableSeats,
      price ?? null,
      eventId
    ];
  }
  const updateEvent = await db_default.query(sqlQuery, sqlQueryParams);
  return updateEvent.rows[0];
};
var deleteEventFromDB = async (userId, eventId) => {
  const parseEventId = parseInt(eventId);
  if (Number.isNaN(parseEventId))
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "event id is not valid" }
    ]);
  const {
    rows: [event]
  } = await db_default.query(
    `
    SELECT organizer_id FROM events 
    WHERE id=$1
    `,
    [eventId]
  );
  if (!event) throw new AppError("Event not found", 404);
  if (event.organizer_id !== userId)
    throw new AppError("Forbidden Access - not the owner", 403);
  const { rows: confirmedTickets } = await db_default.query(
    `
    SELECT tickets_booked FROM bookings 
    WHERE event_id=$1 AND status='confirmed'
    `,
    [eventId]
  );
  if (confirmedTickets.length) {
    throw new AppError("Event has confirmed bookings cannot be deleted", 400);
  }
  const deleteEvent2 = await db_default.query(
    `
  DELETE FROM events
  WHERE id=$1
  `,
    [eventId]
  );
  return null;
};
var eventService = {
  insertEvnetIntoDB,
  retriveAllEvents,
  retriveSingleEvent,
  updateEventIntoDB,
  deleteEventFromDB
};

// src/modules/events/events.controller.ts
var createEvent = async (req, res) => {
  const user = req.user;
  try {
    const result = await eventService.insertEvnetIntoDB(user.id, req.body);
    res.status(201).json({
      success: true,
      message: "Event creation successfull",
      data: result
    });
  } catch (error) {
    console.log(error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var getAllEvent = async (req, res) => {
  try {
    const result = await eventService.retriveAllEvents();
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var getSingleEventById = async (req, res) => {
  try {
    const result = await eventService.retriveSingleEvent(
      req.params.id
    );
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var updateSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const result = await eventService.updateEventIntoDB(
      user.id,
      id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const result = await eventService.deleteEventFromDB(user.id, id);
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: result
    });
  } catch (error) {
    console.log("error from update handler", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var eventControllers = {
  createEvent,
  getAllEvent,
  getSingleEventById,
  updateSingleEvent,
  deleteEvent
};

// src/types/application.types.ts
var USER_ROLES = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/modules/events/events.route.ts
var eventsRouter = Router2();
eventsRouter.get("/", eventControllers.getAllEvent);
eventsRouter.get("/:id", eventControllers.getSingleEventById);
eventsRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRole(USER_ROLES.organizer),
  eventControllers.createEvent
);
eventsRouter.patch("/:id", authMiddleware.verifyToken, authMiddleware.verifyRole(USER_ROLES.organizer), eventControllers.updateSingleEvent);
eventsRouter.delete("/:id", authMiddleware.verifyToken, authMiddleware.verifyRole(USER_ROLES.organizer), eventControllers.deleteEvent);
var events_route_default = eventsRouter;

// src/modules/bookings/bookings.route.ts
import { Router as Router3 } from "express";

// src/modules/bookings/bookings.service.ts
var insertBookintIntoDB = async (user, bookingPayload) => {
  if (!bookingPayload) {
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "event_id is required" },
      { field: "tickets_booked", message: "tickets_booked is required" }
    ]);
  }
  const { event_id, tickets_booked } = bookingPayload;
  if (!event_id) {
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "event_id is required" }
    ]);
  }
  if (!tickets_booked) {
    throw new AppError("Validation failed", 400, [
      { field: "tickets_booked", message: "tickets_booked is required" }
    ]);
  }
  const parseEventId = parseInt(event_id);
  const parseTicketsBooked = parseInt(tickets_booked);
  if (Number.isNaN(parseEventId)) throw new AppError("Validation failed", 400, [
    { field: "event_id", message: "Invalid event_id" }
  ]);
  if (Number.isNaN(parseTicketsBooked))
    throw new AppError("Validation failed", 400, [
      { field: "tickets_booked", message: "Invalid tickets_booked amount" }
    ]);
  const {
    rows: [event]
  } = await db_default.query(
    ` 
  SELECT * FROM events 
  WHERE id=$1
  `,
    [parseEventId]
  );
  if (!event) {
    throw new AppError("Event not found", 404);
  }
  const { organizer_id, price, total_seats, available_seats, date, id } = event;
  if (organizer_id === user.id)
    throw new AppError("organizers cannot book their own events", 403);
  if (new Date(date) < /* @__PURE__ */ new Date())
    throw new AppError("Event date has already passed", 400);
  if (parseTicketsBooked <= 0)
    throw new AppError("Tickets booked must be greater than 0", 400);
  if (available_seats < parseTicketsBooked)
    throw new AppError("Insufficient seats", 400);
  const totalBookingPrice = price * parseTicketsBooked;
  const decrementAvailableSeats = await db_default.query(
    `UPDATE events 
  SET available_seats=$1
  WHERE id=$2 RETURNING *
    `,
    [available_seats - parseTicketsBooked, id]
  );
  const result = await db_default.query(
    `
    INSERT INTO bookings (event_id,attendee_id,tickets_booked,total_price,status)
    VALUES ($1,$2,$3,$4,$5) RETURNING *
    `,
    [parseEventId, user.id, parseTicketsBooked, totalBookingPrice, "confirmed"]
  );
  return result.rows[0];
};
var retriveBookingsFromDB = async (id) => {
  const { rows } = await db_default.query(`
  SELECT b.id,b.tickets_booked,b.total_price,b.status,b.created_at,
json_build_object('id',e.id,'title',e.title,'date',e.date,'location',e.location) AS event
FROM bookings b 
INNER JOIN events e ON e.id = b.event_id  
WHERE b.attendee_id=$1
ORDER BY b.created_at DESC
  `, [id]);
  return rows;
};
var updateBookingIntoDB = async (bookingId, userId) => {
  const parseBookingId = parseInt(bookingId);
  if (Number.isNaN(parseBookingId))
    throw new AppError("Validation failed", 400, [
      { field: "id", message: "Invalid booking id" }
    ]);
  const {
    rows: [booking]
  } = await db_default.query(
    `
SELECT * FROM bookings 
WHERE id=$1
  `,
    [parseBookingId]
  );
  if (!booking) throw new AppError("Booking not found", 404);
  const { attendee_id, event_id, status, tickets_booked } = booking;
  if (attendee_id !== userId)
    throw new AppError(
      "Forbidden access - only ticket owner can cancel booking",
      403
    );
  if (status === "cancelled")
    throw new AppError("Conflict - booking already cancelled", 409);
  const {
    rows: [event]
  } = await db_default.query(
    `
    SELECT * FROM events 
    WHERE id=$1
    `,
    [event_id]
  );
  if (new Date(event.date) < /* @__PURE__ */ new Date())
    throw new AppError(
      "A booking cannot be cancelled after the event has started",
      400
    );
  const {
    rows: [updatedBooking]
  } = await db_default.query(
    `
  UPDATE bookings 
  SET status=$1,
  updated_at=NOW()
  WHERE id=$2
  `,
    ["cancelled", parseBookingId]
  );
  const calculateAvailableSeat = event.available_seats + tickets_booked;
  const updateEvent = await db_default.query(
    `
UPDATE events 
SET available_seats=$1,updated_at=NOW()
WHERE id=$2  
`,
    [calculateAvailableSeat, event_id]
  );
  return updatedBooking;
};
var bookingsService = {
  insertBookintIntoDB,
  retriveBookingsFromDB,
  updateBookingIntoDB
};

// src/modules/bookings/bookings.controller.ts
var bookEventTicket = async (req, res) => {
  try {
    const result = await bookingsService.insertBookintIntoDB(
      req.user,
      req.body
    );
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var getUserBookings = async (req, res) => {
  try {
    const user = req.user;
    const result = await bookingsService.retriveBookingsFromDB(user.id);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var cancelBooking = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const result = await bookingsService.updateBookingIntoDB(id, user.id);
    res.status(200).json({ success: true, message: "Booking cancelled successfully", data: result });
  } catch (error) {
    console.log(error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
      errors: error.errors
    });
  }
};
var bookingControllers = {
  bookEventTicket,
  getUserBookings,
  cancelBooking
};

// src/modules/bookings/bookings.route.ts
var bookingsRouter = Router3();
bookingsRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRole(USER_ROLES.attendee, USER_ROLES.organizer),
  bookingControllers.bookEventTicket
);
bookingsRouter.get(
  "/",
  authMiddleware.verifyToken,
  bookingControllers.getUserBookings
);
bookingsRouter.patch(
  "/:id/cancel",
  authMiddleware.verifyToken,
  authMiddleware.verifyRole(USER_ROLES.attendee, USER_ROLES.organizer),
  bookingControllers.cancelBooking
);
var bookings_route_default = bookingsRouter;

// src/middleware/globalErrorHandlerMiddleware.ts
var globalErrorHandlerMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error!";
  res.status(statusCode).json({ success: false, message });
};
var globalErrorHandlerMiddleware_default = globalErrorHandlerMiddleware;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.urlencoded());
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", events_route_default);
app.use("/api/v1/bookings", bookings_route_default);
app.get("/", (req, res) => {
  res.send("Hello world");
});
app.use((req, res, next) => {
  const notFoundError = new AppError(`Not Found - ${req.originalUrl}`, 404);
  next(notFoundError);
});
app.use(globalErrorHandlerMiddleware_default);
var app_default = app;

// src/db/initDb.ts
var creatingTableQuery = `
CREATE TABLE IF NOT EXISTS users (

id SERIAL PRIMARY KEY,
name VARCHAR(255) NOT NULL,
email VARCHAR(255) UNIQUE NOT NULL,
password VARCHAR(255) NOT NULL,
role VARCHAR(25) NOT NULL CHECK (role IN ('attendee','organizer')) DEFAULT 'attendee',
created_at TIMESTAMP DEFAULT NOW(),
updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
description TEXT NOT NULL,
category VARCHAR(255) NOT NULL,
date TIMESTAMPTZ NOT NULL,
location VARCHAR(255) NOT NULL,
total_seats INT NOT NULL CHECK (total_seats>0),
available_seats INT NOT NULL CHECK (available_seats>=0 AND available_seats<=total_seats) ,
price NUMERIC(10,2) NOT NULL CHECK (price>=0),
organizer_id INT NOT NULL REFERENCES users(id),
created_at TIMESTAMP DEFAULT NOW(),
updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (

id SERIAL PRIMARY KEY,
event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
attendee_id INT NOT NULL REFERENCES users(id),
tickets_booked INT NOT NULL CHECK (tickets_booked>0),
total_price NUMERIC(10,2) NOT NULL,
status VARCHAR(25) NOT NULL CHECK (status IN ('confirmed','cancelled')) DEFAULT 'confirmed',
created_at TIMESTAMP DEFAULT NOW(),
updated_at TIMESTAMP DEFAULT NOW()
)


`;
var initDb = async () => {
  await db_default.query(creatingTableQuery);
  console.log("Database connected");
};
var initDb_default = initDb;

// src/server.ts
var startServer = async () => {
  try {
    await initDb_default();
    app_default.listen(config_default.port, () => {
      console.log(`Server is running on port ${config_default.port}`);
    });
  } catch (error) {
    console.error("Error from initialize server", error);
  }
};
startServer();
//# sourceMappingURL=server.js.map