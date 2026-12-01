import pool from "../../db";
import { AppError } from "../../utils/AppError";
import type { IEventPayload } from "./events.interface";

const insertEvnetIntoDB = async (
  userId: number,
  eventPayload: IEventPayload,
) => {
  if (!eventPayload) {
    throw new AppError("All required fields must be provided", 400);
  }

  const { title, description, category, date, location, price, total_seats } =
    eventPayload;

  if (
    !title ||
    !description ||
    !category ||
    !date ||
    !location ||
    price === undefined ||
    total_seats === undefined
  )
    throw new AppError("All required fields must be provided", 400);

  if (price < 0) throw new AppError("Price must be 0 or greater", 400);

  if (total_seats <= 0)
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
      new Date(),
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

  if (Number.isNaN(id)) throw new AppError("Invalid event id", 400);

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

export const eventService = {
  insertEvnetIntoDB,
  retriveAllEvents,
  retriveSingleEvent,
};
