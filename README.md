# EventHive API

EventHive is a RESTful backend API for an **Event Management & Ticket Booking** platform built with **Node.js**, **Express 5**, **TypeScript**, and **PostgreSQL**. It supports role-based authentication (`attendee` and `organizer`), event lifecycle management, and ticket booking with real-time seat availability tracking.

---

## 🔗 Project Links

- **Live Deployment URL:** [`https://eventhive-indol.vercel.app`]
- **Interview Video Link 1:** [`https://drive.google.com/file/d/1Sfa7heIyME3s-HTtQv6qPknb_KWV3Hr_/view?usp=drive_link`]
- **Interview Video Link 1:** [`https://drive.google.com/file/d/1eBuGFjptQB9PEVjg3HKys-L90ew_Wi9Y/view?usp=drive_link`]
- **Repository URL:** [`https://github.com/ahmedriadx10/eventhive`]

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Environment Variables (.env.example)](#-environment-variables-envexample)
- [Setup & Installation Instructions](#-setup--installation-instructions)
- [Database Schema](#-database-schema)
- [Authentication & Headers](#-authentication--headers)
- [API Endpoint Documentation](#-api-endpoint-documentation)
  - [Health / Root](#health--root)
  - [Auth Endpoints](#auth-endpoints)
  - [Event Endpoints](#event-endpoints)
  - [Booking Endpoints](#booking-endpoints)
- [Error Response Format](#-error-response-format)

---

## 📖 Project Overview

EventHive enables:
- **Users (`attendee` / `organizer`)** to sign up and log in using JWT-based authentication with `bcryptjs` password hashing.
- **Organizers** to create, update, and delete their own events while enforcing seat-capacity integrity against confirmed bookings.
- **Public Visitors** to browse all upcoming/listed events and view detailed information for a specific event (including organizer details).
- **Authenticated Users (`attendee` & `organizer`)** to book tickets for events (excluding their own organized events), view their booking history, and cancel confirmed bookings prior to the event date to restore available seats.

---

## 🛠 Tech Stack

- **Runtime:** Node.js (ESM)
- **Framework:** Express v5 (`express`)
- **Language:** TypeScript (`tsup` for production bundling, `tsx` for development)
- **Database:** PostgreSQL (`pg`)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- **Deployment Configuration:** Vercel (`vercel.json`)

---

## 📁 Project Structure

```text
eventhive/
├── src/
│   ├── app.ts                              # Express app setup, routes & 404/error middleware
│   ├── server.ts                           # Server bootstrap & DB initialization
│   ├── config/
│   │   └── index.ts                        # Environment configuration loader
│   ├── db/
│   │   ├── index.ts                        # PostgreSQL connection pool
│   │   └── initDb.ts                       # Table creation DDL (users, events, bookings)
│   ├── middleware/
│   │   ├── auth.middleware.ts              # verifyToken & verifyRole middlewares
│   │   └── globalErrorHandlerMiddleware.ts # Global Express error handler
│   ├── modules/
│   │   ├── auth/                           # Signup & Login module
│   │   ├── events/                         # Event CRUD module
│   │   └── bookings/                       # Ticket booking & cancellation module
│   ├── types/
│   │   ├── application.types.ts            # Role constants and types
│   │   └── index.d.ts                      # Express Request user augmentation
│   └── utils/
│       ├── AppError.ts                     # Custom operational error class
│       ├── jwtTokenHelper.ts               # JWT signing helper
│       └── passwordHelpers.ts              # Password hashing & verification helpers
├── .env.example
├── package.json
├── tsconfig.json
├── tsup.config.ts
└── vercel.json
```

---

## 🔐 Environment Variables (`.env.example`)

Create a `.env` file in the project root based on `.env.example`:

```env
DATABASE_URL=postgresql://neondb_owner:npg_asasdfasdfasdf@ep-frosty-sea-biodtsp2.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
JWT_SECRET=ABASDflasdfljasdfljsdf
JWT_EXPIRES_IN='1d'
PORT=6000
```

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:password@host/db?sslmode=require` |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | `your_jwt_secret_key` |
| `JWT_EXPIRES_IN` | Token expiration reference | `'1d'` |
| `PORT` | Port number for the Express HTTP server | `6000` |

---

## 🚀 Setup & Installation Instructions

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**
- **PostgreSQL** database (local instance or cloud-hosted such as Neon)

### Local Development Setup

1. **Clone the repository:**
   ```bash
   git clone <YOUR_REPOSITORY_URL>
   cd eventhive
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and update the values with your PostgreSQL connection string and JWT secret:
   ```bash
   cp .env.example .env
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   > On startup, `initDb()` automatically initializes the `users`, `events`, and `bookings` tables in PostgreSQL if they do not already exist.

5. **Build and run for production:**
   ```bash
   npm run build
   npm start
   ```

### Available Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch src/server.ts` | Runs the server in watch mode for development |
| `npm run build` | `tsup` | Bundles `src/server.ts` into `dist/server.js` (ESM) |
| `npm start` | `node dist/server.js` | Runs the compiled production bundle |

---

## 🗄 Database Schema

The application initializes three relational tables in PostgreSQL (`src/db/initDb.ts`):

- **`users`**: `id`, `name`, `email` (unique), `password` (hashed), `role` (`'attendee' | 'organizer'`, default `'attendee'`), `created_at`, `updated_at`
- **`events`**: `id`, `title`, `description`, `category`, `date` (`TIMESTAMPTZ`), `location`, `total_seats` (`> 0`), `available_seats` (`0 <= available_seats <= total_seats`), `price` (`NUMERIC(10,2) >= 0`), `organizer_id` (`REFERENCES users(id)`), `created_at`, `updated_at`
- **`bookings`**: `id`, `event_id` (`REFERENCES events(id) ON DELETE CASCADE`), `attendee_id` (`REFERENCES users(id)`), `tickets_booked` (`> 0`), `total_price` (`NUMERIC(10,2)`), `status` (`'confirmed' | 'cancelled'`, default `'confirmed'`), `created_at`, `updated_at`

---

## 🔑 Authentication & Headers

Protected endpoints require a valid JWT token obtained from `POST /api/v1/auth/login` in the `Authorization` header:

```http
Authorization: Bearer <token> or Authorization: <token>
Content-Type: application/json
```

*(The `verifyToken` middleware accepts both `Bearer <token>` and a raw token string, and validates that the user still exists in the database.)*

---

## 📚 API Endpoint Documentation

**Base URL (Local):** `http://localhost:6000`  
**Base URL (Live):** `[ADD_LIVE_DEPLOYMENT_URL_HERE]`  
**API Prefix:** `/api/v1`

### Endpoint Summary

| Method | Endpoint | Access Criteria | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Root health check |
| `POST` | `/api/v1/auth/signup` | Public | Register a new user |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user & get JWT |
| `GET` | `/api/v1/events` | Public | Retrieve all events |
| `GET` | `/api/v1/events/:id` | Public | Retrieve single event with organizer info |
| `POST` | `/api/v1/events` | Organizer only | Create a new event |
| `PATCH` | `/api/v1/events/:id` | Organizer (Owner only) | Update an existing event |
| `DELETE` | `/api/v1/events/:id` | Organizer (Owner only) | Delete an event (if no confirmed bookings) |
| `POST` | `/api/v1/bookings` | Authenticated (`attendee` / `organizer`) | Book tickets for an event |
| `GET` | `/api/v1/bookings` | Authenticated user | Retrieve current user's bookings |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Booking Owner (`attendee` / `organizer`) | Cancel a booking & restore seats |

---

### Health / Root

#### 1. Root Check
- **Method & Path:** `GET /`
- **Access Criteria:** Public
- **Response (`200 OK`):**
  ```text
  Hello world
  ```

---

### Auth Endpoints

#### 1. Register User (Signup)
- **Method & Path:** `POST /api/v1/auth/signup`
- **Access Criteria:** Public
- **Headers:**
  ```http
  Content-Type: application/json
  ```
- **Request Body:**
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "StrongPassword123",
    "role": "attendee"
  }
  ```
  - `name` (`string`, **required**)
  - `email` (`string`, **required**, unique)
  - `password` (`string`, **required**)
  - `role` (`"attendee" | "organizer"`, optional — defaults to `"attendee"`)

- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee",
      "created_at": "2026-12-02T17:00:00.000Z",
      "updated_at": "2026-12-02T17:00:00.000Z"
    }
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Missing required fields (`"Validation failed"`) or invalid role (`"Role must be attendee or organizer"`).
  - `409 Conflict` — Email already exists (`"Email already registered"`).

---

#### 2. User Login
- **Method & Path:** `POST /api/v1/auth/login`
- **Access Criteria:** Public
- **Headers:**
  ```http
  Content-Type: application/json
  ```
- **Request Body:**
  ```json
  {
    "email": "john@example.com",
    "password": "StrongPassword123"
  }
  ```
  - `email` (`string`, **required**)
  - `password` (`string`, **required**)

- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "John Doe",
        "email": "john@example.com",
        "role": "attendee"
      }
    }
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Missing `email` or `password` (`"Validation failed"`).
  - `401 Unauthorized` — Wrong email or password (`"Invalid email or password "`).

---

### Event Endpoints

#### 1. Get All Events
- **Method & Path:** `GET /api/v1/events`
- **Access Criteria:** Public
- **Headers:** None required
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "Tech Summit 2026",
        "description": "Annual technology and architecture conference",
        "category": "Technology",
        "date": "2026-12-25T10:00:00.000Z",
        "location": "Dhaka, Bangladesh",
        "total_seats": 100,
        "available_seats": 95,
        "price": "500.00",
        "organizer_id": 2,
        "created_at": "2026-12-02T17:00:00.000Z",
        "updated_at": "2026-12-02T17:00:00.000Z"
      }
    ]
  }
  ```

---

#### 2. Get Single Event by ID
- **Method & Path:** `GET /api/v1/events/:id`
- **Access Criteria:** Public
- **Headers:** None required
- **Path Parameters:**
  - `id` (`number`, **required**) — Event ID
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "Tech Summit 2026",
      "description": "Annual technology and architecture conference",
      "category": "Technology",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka, Bangladesh",
      "total_seats": 100,
      "available_seats": 95,
      "price": "500.00",
      "organizer_id": 2,
      "created_at": "2026-12-02T17:00:00.000Z",
      "updated_at": "2026-12-02T17:00:00.000Z",
      "organizer": {
        "id": 2,
        "name": "Jane Organizer",
        "email": "organizer@example.com"
      }
    }
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Non-numeric event ID (`"Validation failed"`).
  - `404 Not Found` — Event does not exist (`"Event not found"`).

---

#### 3. Create Event
- **Method & Path:** `POST /api/v1/events`
- **Access Criteria:** Protected — Authenticated `organizer` only
- **Headers:**
  ```http
  Content-Type: application/json
  Authorization: Bearer <token>
  ```
- **Request Body:**
  ```json
  {
    "title": "Tech Summit 2026",
    "description": "Annual technology and architecture conference",
    "category": "Technology",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Dhaka, Bangladesh",
    "total_seats": 100,
    "price": 500
  }
  ```
  - `title` (`string`, **required**)
  - `description` (`string`, **required**)
  - `category` (`string`, **required**)
  - `date` (`string` / ISO 8601 timestamp, **required**)
  - `location` (`string`, **required**)
  - `total_seats` (`number`, **required**, must be `> 0`)
  - `price` (`number`, **required**, must be `>= 0`)

- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Event creation successfull",
    "data": {
      "id": 1,
      "title": "Tech Summit 2026",
      "description": "Annual technology and architecture conference",
      "category": "Technology",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka, Bangladesh",
      "total_seats": 100,
      "available_seats": 100,
      "price": "500.00",
      "organizer_id": 2,
      "created_at": "2026-12-02T17:00:00.000Z",
      "updated_at": "2026-12-02T17:00:00.000Z"
    }
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Missing required fields, `price < 0`, or `total_seats <= 0`.
  - `401 Unauthorized` — Missing, invalid, or expired token.
  - `403 Forbidden` — Authenticated user does not have the `organizer` role (`"Unauthorized Access"`).

---

#### 4. Update Event
- **Method & Path:** `PATCH /api/v1/events/:id`
- **Access Criteria:** Protected — Authenticated `organizer` who owns the event (`event.organizer_id === user.id`)
- **Headers:**
  ```http
  Content-Type: application/json
  Authorization: Bearer <token>
  ```
- **Path Parameters:**
  - `id` (`number`, **required**) — Event ID
- **Request Body** *(partial update; at least one field is required)*:
  ```json
  {
    "title": "Tech Summit 2026 (Updated)",
    "total_seats": 150,
    "price": 600
  }
  ```
  - Allowed fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.
  - When `total_seats` is updated (positive integer), it must be greater than or equal to already confirmed booked seats, and `available_seats` is recalculated as `total_seats - totalBookedSeats`.

- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "Tech Summit 2026 (Updated)",
      "description": "Annual technology and architecture conference",
      "category": "Technology",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka, Bangladesh",
      "total_seats": 150,
      "available_seats": 145,
      "price": "600.00",
      "organizer_id": 2,
      "created_at": "2026-12-02T17:00:00.000Z",
      "updated_at": "2026-12-02T18:00:00.000Z"
    }
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Invalid event ID, empty request body (`"At least one update field required"`), or `total_seats` lower than sold tickets (`"The new total is lower than the tickets already sold"`).
  - `401 Unauthorized` — Missing, invalid, or expired token.
  - `403 Forbidden` — Not an `organizer`, or not the event owner (`"Forbidden Access - not the owner"`).
  - `404 Not Found` — Event not found (`"Event not found"`).

---

#### 5. Delete Event
- **Method & Path:** `DELETE /api/v1/events/:id`
- **Access Criteria:** Protected — Authenticated `organizer` who owns the event (`event.organizer_id === user.id`). Event cannot be deleted if it has confirmed bookings.
- **Headers:**
  ```http
  Authorization: Bearer <token>
  ```
- **Path Parameters:**
  - `id` (`number`, **required**) — Event ID
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Invalid event ID, or event has confirmed bookings (`"Event has confirmed bookings cannot be deleted"`).
  - `401 Unauthorized` — Missing, invalid, or expired token.
  - `403 Forbidden` — Not an `organizer`, or not the event owner (`"Forbidden Access - not the owner"`).
  - `404 Not Found` — Event not found (`"Event not found"`).

---

### Booking Endpoints

#### 1. Book Event Tickets
- **Method & Path:** `POST /api/v1/bookings`
- **Access Criteria:** Protected — Authenticated `attendee` or `organizer` (organizers cannot book their own events)
- **Headers:**
  ```http
  Content-Type: application/json
  Authorization: Bearer <token>
  ```
- **Request Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
  - `event_id` (`number | string`, **required**)
  - `tickets_booked` (`number | string`, **required**, must be `> 0`)

- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 1,
      "tickets_booked": 2,
      "total_price": "1000.00",
      "status": "confirmed",
      "created_at": "2026-12-02T17:05:00.000Z",
      "updated_at": "2026-12-02T17:05:00.000Z"
    }
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Missing/invalid `event_id` or `tickets_booked`, `tickets_booked <= 0`, past event (`"Event date has already passed"`), or not enough seats (`"Insufficient seats"`).
  - `401 Unauthorized` — Missing, invalid, or expired token.
  - `403 Forbidden` — Organizer trying to book their own event (`"organizers cannot book their own events"`).
  - `404 Not Found` — Event not found (`"Event not found"`).

---

#### 2. Get User Bookings
- **Method & Path:** `GET /api/v1/bookings`
- **Access Criteria:** Protected — Authenticated user (returns only the authenticated user's bookings, ordered by `created_at DESC`)
- **Headers:**
  ```http
  Authorization: Bearer <token>
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "tickets_booked": 2,
        "total_price": "1000.00",
        "status": "confirmed",
        "created_at": "2026-12-02T17:05:00.000Z",
        "event": {
          "id": 1,
          "title": "Tech Summit 2026",
          "date": "2026-12-25T10:00:00.000Z",
          "location": "Dhaka, Bangladesh"
        }
      }
    ]
  }
  ```
- **Possible Error Responses:**
  - `401 Unauthorized` — Missing, invalid, or expired token.

---

#### 3. Cancel Booking
- **Method & Path:** `PATCH /api/v1/bookings/:id/cancel`
- **Access Criteria:** Protected — Authenticated `attendee` or `organizer` who owns the booking (`booking.attendee_id === user.id`). Cannot cancel if the booking is already cancelled or the event date has already passed. Restores `available_seats` on the associated event.
- **Headers:**
  ```http
  Authorization: Bearer <token>
  ```
- **Path Parameters:**
  - `id` (`number`, **required**) — Booking ID
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully"
  }
  ```
- **Possible Error Responses:**
  - `400 Bad Request` — Invalid booking ID, or event already started (`"A booking cannot be cancelled after the event has started"`).
  - `401 Unauthorized` — Missing, invalid, or expired token.
  - `403 Forbidden` — Not the booking owner (`"Forbidden access - only ticket owner can cancel booking"`).
  - `404 Not Found` — Booking not found (`"Booking not found"`).
  - `409 Conflict` — Booking already cancelled (`"Conflict - booking already cancelled"`).

---

## ⚠️ Error Response Format

All error responses follow a consistent JSON structure:

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

For unmatched routes, the server responds with `404 Not Found`:

```json
{
  "success": false,
  "message": "Not Found - /api/v1/unknown"
}
```
