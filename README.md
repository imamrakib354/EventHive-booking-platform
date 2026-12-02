# EventHive

EventHive is a backend API for community events and ticket booking. Organizers can manage events, while attendees and organizers can browse events and book available tickets.

- **Live API:** https://event-hive-mocha.vercel.app/
- **GitHub repository:** https://github.com/imamrakib354/EventHive-booking-platform
- **Interview video 1:** [Watch on Google Drive](https://drive.google.com/file/d/10zwjGG4E2zdJwGKOLb-H-5GGW-hdrq9w/view?usp=sharing)
- **Interview video 2:** [Watch on Google Drive](https://drive.google.com/file/d/1F3LMYrEBwoUTJVfEPupIEUmHU-R9ekrK/view?usp=sharing)

## Features

- User registration and login with JWT authentication
- Organizer and attendee roles
- Event creation, search, updates, and deletion
- Ticket booking with seat availability and automatic price calculation
- Booking history and cancellation
- Refresh-token cookie for generating a new access token

## Technology

Node.js, TypeScript, Express 5, PostgreSQL, `pg`, bcrypt, and JSON Web Tokens.

## Project structure

The project uses a feature-based layered structure: **route → controller → service**.

```text
├── .env.example
├── README.md
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   └── index.ts
    ├── db/
    │   └── db.ts
    ├── middleware/
    │   ├── auth.ts
    │   └── globalErrorHandler.ts
    ├── modules/
    │   ├── auth/
    │   │   ├── auth.controller.ts
    │   │   ├── auth.route.ts
    │   │   └── auth.service.ts
    │   ├── events/
    │   │   ├── event.controller.ts
    │   │   ├── event.interface.ts
    │   │   ├── event.route.ts
    │   │   └── event.service.ts
    │   └── bookings/
    │       ├── booking.controller.ts
    │       ├── booking.interface.ts
    │       ├── booking.route.ts
    │       └── booking.service.ts
    ├── types/
    │   ├── express.d.ts
    │   └── index.ts
    └── utils/
        └── sendResponse.ts
```

## Getting started

### Requirements

- Node.js 22 or 24
- PostgreSQL database
- npm

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/imamrakib354/EventHive-booking-platform.git
   cd EventHive-booking-platform
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and fill in your own values.

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Create a PostgreSQL database and set its connection URL in `.env`. The application creates the tables if they do not exist.

5. Start the development server:

   ```bash
   npm run dev
   ```

   The local API is available at `http://localhost:3000` when `PORT=3000`.

To build and start the application:

```bash
npm run build
npm start
```

## Environment variables

The repository includes `.env.example`:

```env
PORT=3000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=replace-with-a-different-long-random-secret
```

You can also set `FRONTEND_URL` when using a frontend on a different origin.

| Variable | Description |
| --- | --- |
| `PORT` | Local server port. |
| `DATABASE_URL` | PostgreSQL connection URL. |
| `JWT_SECRET` | Secret used to sign access tokens. |
| `JWT_EXPIRES_IN` | Access-token lifetime, for example `7d`. |
| `JWT_REFRESH_SECRET` | Optional separate secret for refresh tokens. If omitted, a refresh secret is derived from `JWT_SECRET`. |
| `FRONTEND_URL` | Optional frontend origin for cross-origin cookie requests. |

Never commit your real `.env` file or share your database password and JWT secrets. For Vercel, add the environment variables in the project's settings.

## API documentation

**Production base URL:** `https://event-hive-mocha.vercel.app/api/v1`

For protected endpoints, provide the access token from login in either format:

```http
Authorization: Bearer <token>
```

or:

```http
Authorization: <token>
```

Send JSON request bodies with `Content-Type: application/json`. Prices and total prices are returned as strings with two decimal places.

### Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Register a user |
| POST | `/auth/login` | Public | Log in |
| POST | `/events` | Organizer | Create an event |
| GET | `/events` | Public | List or search events |
| GET | `/events/:id` | Public | Get one event and its organizer |
| PATCH | `/events/:id` | Event owner | Update an event |
| DELETE | `/events/:id` | Event owner | Delete an event |
| POST | `/bookings` | Authenticated user | Book tickets |
| GET | `/bookings` | Authenticated user | Get own bookings |
| PATCH | `/bookings/:id/cancel` | Booking owner | Cancel a booking |
| POST | `/auth/refresh-token` | Refresh-token cookie | Generate a new access token |

### 1. Register

`POST /auth/signup` — Public

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional and defaults to `attendee`. Accepted roles are `attendee` and `organizer`.

**201 response:**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` invalid input; `409` email already registered.

### 2. Log in

`POST /auth/login` — Public

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 response:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<access_token>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Login also sets an HTTP-only refresh-token cookie. Errors: `400` invalid input; `401` invalid email or password.

### 3. Create an event

`POST /events` — Organizer

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "A workshop on TypeScript patterns.",
  "category": "tech",
  "date": "2099-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201 response:**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "A workshop on TypeScript patterns.",
    "category": "tech",
    "date": "2099-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

The organizer is taken from the access token. Use a valid ISO date, such as the one in the example. Errors: `400` invalid input; `401` missing or invalid token; `403` caller is not an organizer.

### 4. List or search events

`GET /events` — Public

Optional search: `GET /events?search=TypeScript`. Search is a case-insensitive partial match on the title or description. Characters such as `%` and `_` are treated as literal text. Events are ordered newest first.

**200 response:**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "A workshop on TypeScript patterns.",
      "category": "tech",
      "date": "2099-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

An empty result returns `data: []`.

### 5. Get an event

`GET /events/:id` — Public

**200 response:**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "A workshop on TypeScript patterns.",
    "category": "tech",
    "date": "2099-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid ID; `404` event not found.

### 6. Update an event

`PATCH /events/:id` — Organizer who owns the event

Provide at least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, or `price`.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**200 response:**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "A workshop on TypeScript patterns.",
    "category": "tech",
    "date": "2099-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

This example assumes no tickets have been sold.

When `total_seats` changes, available seats are recalculated using confirmed tickets already sold. The new total cannot be lower than the number sold. Price changes affect future bookings only.

Errors: `400` invalid input or insufficient total seats; `401` invalid token; `403` not the owner; `404` event not found.

### 7. Delete an event

`DELETE /events/:id` — Organizer who owns the event

**200 response:**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Events with confirmed bookings cannot be deleted. Cancelled bookings are removed with the event.

Errors: `400` confirmed bookings exist; `401` invalid token; `403` not the owner; `404` event not found.

### 8. Book tickets

`POST /bookings` — Attendee or organizer

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**201 response:**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Organizers cannot book their own events. Errors: `400` invalid input, insufficient seats, or event already started; `401` invalid token; `403` booking own event; `404` event not found.

### 9. Get own bookings

`GET /bookings` — Authenticated user

Returns the logged-in user's bookings, newest first.

**200 response:**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2099-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty result returns `data: []`. Error: `401` missing or invalid token.

### 10. Cancel a booking

`PATCH /bookings/:id/cancel` — Booking owner

**200 response:**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Cancellation restores the booked seats. Errors: `400` invalid ID or event already started; `401` invalid token; `403` not the booking owner; `404` booking not found; `409` already cancelled.

### Extra: refresh access token

`POST /auth/refresh-token` — Requires the `refreshToken` cookie set at login.

Send the cookie with the request. For browser requests across origins, enable credentials and configure `FRONTEND_URL` for your frontend.

**200 response:**

```json
{
  "success": true,
  "message": "Access token generated successfully!",
  "data": {
    "accessToken": "<new_access_token>"
  }
}
```

An absent, invalid, or expired refresh token returns `401`.

## Error responses

Validation errors return a field and message:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

Business errors return `success: false` and a message. Common status codes are `400` for invalid input or business rules, `401` for authentication, `403` for permission, `404` for missing resources, `409` for conflicts, and `500` for unexpected errors.
