import pool from "../../db";
import { AppError } from "../../utils/AppError";
import type { IEventPayload } from "./events.interface";

const insertEvnetIntoDB = async (
  userId: number,
  eventPayload: IEventPayload,
) => {
  if (!eventPayload) {
    throw new AppError("Validation failed", 400, [
      { field: "title", message: "title is required" },
      { field: "description", message: "description is required" },
      { field: "category", message: "category is required" },
      { field: "date", message: "date is required" },
      { field: "location", message: "location is required" },
      { field: "total_seats", message: "total_seats is required" },
      { field: "price", message: "price is required" },
    ]);
  }

  const { title, description, category, date, location, price, total_seats } =
    eventPayload;

  if (!title)
    throw new AppError("Validation failed", 400, [
      { field: "title", message: "title is required" },
    ]);
  if (!description)
    throw new AppError("Validation failed", 400, [
      { field: "description", message: "description is required" },
    ]);
  if (!category)
    throw new AppError("Validation failed", 400, [
      { field: "category", message: "category is required" },
    ]);
  if (!date)
    throw new AppError("Validation failed", 400, [
      { field: "date", message: "date is required" },
    ]);
  if (!location)
    throw new AppError("Validation failed", 400, [
      { field: "location", message: "location is required" },
    ]);

  if (total_seats === undefined || total_seats === null)
    throw new AppError("Validation failed", 400, [
      { field: "total_seats", message: "total_seats is required" },
    ]);

  if (price === undefined || price === null) {
    throw new AppError("Validation failed", 400, [
      { field: "price", message: "price is required" },
    ]);
  }

  if (isNaN(price) || price < 0)
    throw new AppError("Price must be 0 or greater", 400);

  if (isNaN(total_seats) || total_seats <= 0)
    throw new AppError("Total seats must be greater than 0", 400);

  const result = await pool.query(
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
      userId,
    ],
  );

  return result.rows[0];
};

const retriveAllEvents = async () => {
  const result = await pool.query(` 
  SELECT * FROM events
  ORDER BY created_at DESC
  `);

  return result.rows;
};

const retriveSingleEvent = async (reqParamsId: string) => {
  const id = parseInt(reqParamsId, 10);

  if (Number.isNaN(id))
    throw new AppError("Validation failed", 400, [
      { field: "id", message: "Invalid event id" },
    ]);

  const {
    rows: [event],
  } = await pool.query(
    `
SELECT * FROM events 
WHERE id=$1    
    `,
    [id],
  );

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  const {
    rows: [organizer],
  } = await pool.query(
    `
  SELECT id,name,email FROM users 
  WHERE id=$1
  `,
    [event.organizer_id],
  );

  return { ...event, organizer };
};

const updateEventIntoDB = async (
  userId: number,
  eventId: string,
  eventPayload: Partial<IEventPayload>,
) => {
  const parseEventId = parseInt(eventId);

  if (Number.isNaN(parseEventId))
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "Invalid event id" },
    ]);

  if (!eventPayload || Object.keys(eventPayload).length === 0)
    throw new AppError("At least one update field required", 400);

  const { title, description, category, date, location, total_seats, price } =
    eventPayload;

  // validate input
  //find event
  //validate organizer with event organizer_id

  const {
    rows: [event],
  } = await pool.query(
    `
  SELECT * FROM events 
  WHERE id=$1
  `,
    [eventId],
  );

  if (!event) throw new AppError("Event not found", 404);

  if (event.organizer_id !== userId)
    throw new AppError("Forbidden Access - not the owner", 403);

  // calculate total booking for this event

  const { rows: bookingsResult } = await pool.query(
    `SELECT tickets_booked FROM bookings 
WHERE event_id=$1 
AND status = 'confirmed'
`,
    [eventId],
  );

  const totalBookedSeats = bookingsResult.length
    ? bookingsResult.reduce((acc, cur) => acc + cur.tickets_booked, 0)
    : 0;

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
    null, // can send only null because if total_seats is not provided, we want to keep the existing value
    null, // can send only null
    price ?? null,
    eventId,
  ];

  if (total_seats && Number.isInteger(total_seats) && total_seats > 0) {
    if (total_seats < totalBookedSeats)
      throw new AppError(
        "The new total is lower than the tickets already sold",
        400,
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
      eventId,
    ];
  }
  const updateEvent = await pool.query(sqlQuery, sqlQueryParams);

  return updateEvent.rows[0];
};

const deleteEventFromDB = async (userId: number, eventId: string) => {
  const parseEventId = parseInt(eventId);

  if (Number.isNaN(parseEventId))
    throw new AppError("Validation failed", 400, [
      { field: "event_id", message: "event id is not valid" },
    ]);

  const {
    rows: [event],
  } = await pool.query(
    `
    SELECT organizer_id FROM events 
    WHERE id=$1
    `,
    [eventId],
  );

  if (!event) throw new AppError("Event not found", 404);

  if (event.organizer_id !== userId)
    throw new AppError("Forbidden Access - not the owner", 403);

  const { rows: confirmedTickets } = await pool.query(
    `
    SELECT tickets_booked FROM bookings 
    WHERE event_id=$1 AND status='confirmed'
    `,
    [eventId],
  );

  if (confirmedTickets.length) {
    throw new AppError("Event has confirmed bookings cannot be deleted", 400);
  }

  const deleteEvent = await pool.query(
    `
  DELETE FROM events
  WHERE id=$1
  `,
    [eventId],
  );

  return null;
};

export const eventService = {
  insertEvnetIntoDB,
  retriveAllEvents,
  retriveSingleEvent,
  updateEventIntoDB,
  deleteEventFromDB,
};
