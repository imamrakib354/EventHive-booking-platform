
import { pool } from "../../db/db";
import type { IEvent } from "./event.interface";

// Create Event
const createEventIntoDB = async (
  payload: IEvent,
  organizerId: number,
) => {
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
      organizerId,
    ],
  );

  return result.rows[0];
};

// Get All Events with Optional Search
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

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
};
