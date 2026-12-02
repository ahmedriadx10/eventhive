import type { JwtPayload } from "jsonwebtoken";
import { AppError } from "../../utils/AppError";
import type { IEventBooking } from "./bookings.interface";
import pool from "../../db";

const insertBookintIntoDB = async (
  user: JwtPayload,
  bookingPayload: IEventBooking,
) => {
  if (!bookingPayload) {
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "event_id is required" },
      { field: "tickets_booked", message: "tickets_booked is required" }
    ]);
  }

  const { event_id, tickets_booked } = bookingPayload;
  // NB: if user never sent event_id or tickets_booked can send validate error
if(!event_id){
  throw new AppError("Validation failed", 400, [
    { field: "event_id", message: "event_id is required" }
  ]);
}
if(!tickets_booked){
  throw new AppError("Validation failed", 400, [
    { field: "tickets_booked", message: "tickets_booked is required" }
  ]);
}
  //parsing event_id and tickets_booked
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
  
  // const { rows } = await pool.query(
  //   `
  //   SELECT id,tickets_booked,total_price,status,created_at,event_id FROM bookings 
  //   WHERE attendee_id=$1 
  //   ORDER BY created_at DESC
  //   `,
  //   [id],
  // );
const {rows}=await pool.query(`
  SELECT b.id,b.tickets_booked,b.total_price,b.status,b.created_at,
json_build_object('id',e.id,'title',e.title,'date',e.date,'location',e.location) AS event
FROM bookings b 
INNER JOIN events e ON e.id = b.event_id  
WHERE b.attendee_id=$1
ORDER BY b.created_at DESC
  `,[id])

  return rows;
};
const updateBookingIntoDB = async (bookingId: string, userId: number) => {
  const parseBookingId = parseInt(bookingId);
  // console.log('parsed booking id',parseBookingId)
  if (Number.isNaN(parseBookingId))
    throw new AppError("Validation failed", 400, [
      { field: "id", message: "Invalid booking id" },
    ]);

  const {
    rows: [booking],
  } = await pool.query(
    `
SELECT * FROM bookings 
WHERE id=$1
  `,
    [parseBookingId],
  );

  if (!booking) throw new AppError("Booking not found", 404);

  const { attendee_id, event_id, status, tickets_booked } = booking;
// console.log("booking status",status)
  if (attendee_id !== userId)
    throw new AppError(
      "Forbidden access - only ticket owner can cancel booking",
      403,
    );

  if (status === "cancelled")
    throw new AppError("Conflict - booking already cancelled", 409);
// console.log('event_id',event_id)
  const {
    rows: [event],
  } = await pool.query(
    `
    SELECT * FROM events 
    WHERE id=$1
    `,
    [event_id],
  );

  // console.log('event',event)

  if (new Date(event.date) < new Date())
    throw new AppError(
      "A booking cannot be cancelled after the event has started",
      400,
    );

  const {
    rows: [updatedBooking],
  } = await pool.query(
    `
  UPDATE bookings 
  SET status=$1,
  updated_at=NOW()
  WHERE id=$2
  `,
    ["cancelled", parseBookingId],
  );
// console.log('ticket booked',tickets_booked)
  const calculateAvailableSeat = event.available_seats + tickets_booked;
  // console.log('calulated available seat',calculateAvailableSeat)
  const updateEvent = await pool.query(
    `
UPDATE events 
SET available_seats=$1,updated_at=NOW()
WHERE id=$2  
`,
    [calculateAvailableSeat, event_id],
  );


return updatedBooking



};

export const bookingsService = {
  insertBookintIntoDB,
  retriveBookingsFromDB,
  updateBookingIntoDB,
};
