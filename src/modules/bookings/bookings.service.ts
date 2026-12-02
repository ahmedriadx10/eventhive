import type { JwtPayload } from "jsonwebtoken";
import { AppError } from "../../utils/AppError";
import type { IEventBooking } from "./bookings.interface";
import pool from "../../db";

const insertBookintIntoDB = async (
  user: JwtPayload,
  bookingPayload: IEventBooking,
) => {
  if (!bookingPayload) {
    throw new AppError("All required fields must be provided", 400);
  }

  const { event_id, tickets_booked } = bookingPayload;
  // NB: if user never sent event_id or tickets_booked can send validate error

  //parsing event_id and tickets_booked
  const parseEventId = parseInt(event_id);
  const parseTicketsBooked = parseInt(tickets_booked);
  if (Number.isNaN(parseEventId)) throw new AppError("Invalid event_id", 400);
  if (Number.isNaN(parseTicketsBooked))
    throw new AppError("Invalid tickets_booked amount", 400);

  const {
    rows: [event],
  } = await pool.query(
    ` 
  SELECT * FROM events 
  WHERE id=$1
  `,
    [parseEventId],
  );

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  const { organizer_id, price, total_seats, available_seats, date, id } = event;

  if (organizer_id === user.id)
    throw new AppError("organizers cannot book their own events", 403);

  if (new Date(date) < new Date())
    throw new AppError("Event date has already passed", 400);

  if (parseTicketsBooked <= 0)
    throw new AppError("Tickets booked must be greater than 0", 400);

  if (available_seats < parseTicketsBooked)
    throw new AppError("Insufficient seats", 400);

  const totalBookingPrice = price * parseTicketsBooked;

  const decrementAvailableSeats = await pool.query(
    `UPDATE events 
  SET available_seats=$1
  WHERE id=$2 RETURNING *
    `,
    [available_seats - parseTicketsBooked, id],
  );

  // console.log(decrementAvailableSeats.rows[0]);

  const result = await pool.query(
    `
    INSERT INTO bookings (event_id,attendee_id,tickets_booked,total_price,status)
    VALUES ($1,$2,$3,$4,$5) RETURNING *
    `,
    [parseEventId, user.id, parseTicketsBooked, totalBookingPrice, "confirmed"],
  );

  return result.rows[0];
};

const retriveBookingsFromDB = async (id: number) => {
  const { rows } = await pool.query(
    `
    SELECT id,tickets_booked,total_price,status,created_at FROM bookings 
    WHERE attendee_id=$1 
    ORDER BY created_at DESC
    `,
    [id],
  );

  return rows;
};
const updateBookingIntoDB = async () => {};

export const bookingsService = {
  insertBookintIntoDB,
  retriveBookingsFromDB,
  updateBookingIntoDB,
};
