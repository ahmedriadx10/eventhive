import pool from ".";

const creatingTableQuery = `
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

const initDb = async () => {
  await pool.query(creatingTableQuery);
  console.log("Database connected");
};

export default initDb;
