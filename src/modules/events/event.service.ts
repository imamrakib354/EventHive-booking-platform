import { pool } from "../../db/db";
import type { IEvent } from "./event.interface";

// 1. Create Event
const createEventIntoDB = async (payload: IEvent) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  const available_seats = total_seats;

  // Temporary organizer ID for local testing
  const organizer_id = 1;

  const result = await pool.query(
    `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
    ],
  );

  return result.rows[0];
};

// 2. Get All Events
const getAllEventsFromDB = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `
      SELECT * FROM events
      WHERE title ILIKE $1
      OR description ILIKE $1
      ORDER BY created_at DESC
      `,
      [`%${search}%`],
    );

    return result.rows;
  }

  const result = await pool.query(
    `
    SELECT * FROM events
    ORDER BY created_at DESC
    `,
  );

  return result.rows;
};

// 3. Get Single Event
const getSingleEventFromDB = async (id: number) => {
  const event = await pool.query(
    `
    SELECT * FROM events
    WHERE id = $1
    `,
    [id],
  );

  if (event.rows.length === 0) {
    throw new Error("Event not found");
  }

  const organizer = await pool.query(
    `
    SELECT id, name, email
    FROM users
    WHERE id = $1
    `,
    [event.rows[0].organizer_id],
  );

  return {
    ...event.rows[0],
    organizer: organizer.rows[0],
  };
};

// 4. Update Event
const updateEventFromDB = async (
  id: number,
  payload: Partial<IEvent>,
) => {
  const event = await pool.query(
    `
    SELECT * FROM events
    WHERE id = $1
    `,
    [id],
  );

  if (event.rows.length === 0) {
    throw new Error("Event not found");
  }

  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ] as const;

  const setFields: string[] = [];
  const values: unknown[] = [];

  // Build dynamic SET query
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      values.push(payload[field]);
      setFields.push(`${field} = $${values.length}`);
    }
  }

  if (setFields.length === 0) {
    throw new Error("No fields provided for update");
  }

  // Recalculate available seats
  if (payload.total_seats !== undefined) {
    const bookings = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1
      AND status = 'confirmed'
      `,
      [id],
    );

    const sold = Number(bookings.rows[0].sold);

    const available_seats = payload.total_seats - sold;

    if (available_seats < 0) {
      throw new Error(
        "Total seats cannot be lower than tickets already sold",
      );
    }

    values.push(available_seats);
    setFields.push(`available_seats = $${values.length}`);
  }

  setFields.push("updated_at = NOW()");

  values.push(id);

  const result = await pool.query(
    `
    UPDATE events
    SET ${setFields.join(", ")}
    WHERE id = $${values.length}
    RETURNING *
    `,
    values,
  );

  return result.rows[0];
};

// 5. Delete Event
const deleteEventFromDB = async (id: number) => {
  const event = await pool.query(
    `
    SELECT * FROM events
    WHERE id = $1
    `,
    [id],
  );

  if (event.rows.length === 0) {
    throw new Error("Event not found");
  }

  // Check confirmed bookings
  const bookings = await pool.query(
    `
    SELECT id FROM bookings
    WHERE event_id = $1
    AND status = 'confirmed'
    LIMIT 1
    `,
    [id],
  );

  if (bookings.rows.length > 0) {
    throw new Error(
      "Cannot delete event with confirmed bookings",
    );
  }

  await pool.query(
    `
    DELETE FROM events
    WHERE id = $1
    `,
    [id],
  );

  return null;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteEventFromDB,
};