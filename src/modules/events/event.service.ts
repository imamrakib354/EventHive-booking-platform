import { pool } from "../../db/db";
import { AppError } from "../../middleware/globalErrorHandler";
import type { Role } from "../../types";
import type { IEvent } from "./event.interface";

export function validateEvent(body: unknown, partial = false): Partial<IEvent> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "Invalid request body", "body");
  }
  const data = body as Record<string, unknown>;
  const fields = ["title", "description", "category", "date", "location", "total_seats", "price"];
  const invalidField = Object.keys(data).find((key) => !fields.includes(key));
  if (invalidField) throw new AppError(400, "Invalid event field", invalidField);
  if (!Object.keys(data).length) throw new AppError(400, "At least one field is required", "body");
  for (const field of fields) {
    const value = data[field];
    if (value === undefined && partial) continue;
    if (["title", "description", "category", "date", "location"].includes(field)) {
      if (typeof value !== "string" || !value.trim()) throw new AppError(400, `Invalid ${field}`, field);
      if (field === "date") {
        const match = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(value);
        if (!match) throw new AppError(400, "Invalid date", field);
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth || !Number.isFinite(Date.parse(value))) {
          throw new AppError(400, "Invalid date", field);
        }
      }
      if ((field === "title" && value.length > 255) || (field === "category" && value.length > 100)) {
        throw new AppError(400, `Invalid ${field}`, field);
      }
    } else if (field === "total_seats") {
      if (typeof value !== "number" || !Number.isInteger(value) || value <= 0 || value > 2147483647) {
        throw new AppError(400, "Invalid total_seats", "total_seats");
      }
    } else if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 10000000000 || Math.abs(value * 100 - Math.round(value * 100)) > 1e-7) {
      throw new AppError(400, "Invalid price", "price");
    }
  }
  return data as Partial<IEvent>;
}

const createEventIntoDB = async (payload: IEvent, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(
    `INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );
  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  const searchText = search?.replace(/[\\%_]/g, "\\$&");
  const result = search
    ? await pool.query("SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC", [`%${searchText}%`])
    : await pool.query("SELECT * FROM events ORDER BY created_at DESC");
  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*, json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e JOIN users u ON u.id = e.organizer_id WHERE e.id = $1`, [id],
  );
  if (!result.rows[0]) throw new AppError(404, "Event not found");
  return result.rows[0];
};

type User = { id: number; role: Role };
const updateEventFromDB = async (id: number, body: unknown, user: User) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event = (await client.query("SELECT * FROM events WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (user.role !== "organizer" || event.organizer_id !== user.id) throw new AppError(403, "Forbidden");
    const payload = validateEvent(body, true);
    let availableSeats = event.available_seats;
    if (payload.total_seats !== undefined) {
      const bookings = await client.query(
        "SELECT COALESCE(SUM(tickets_booked), 0) AS sold FROM bookings WHERE event_id = $1 AND status = 'confirmed'", [id],
      );
      availableSeats = payload.total_seats - Number(bookings.rows[0].sold);
      if (availableSeats < 0) throw new AppError(400, "Total seats cannot be lower than tickets already sold");
    }
    const result = await client.query(
      `UPDATE events SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        price = COALESCE($7, price),
        available_seats = $8,
        updated_at = NOW()
       WHERE id = $9 RETURNING *`,
      [
        payload.title ?? null,
        payload.description ?? null,
        payload.category ?? null,
        payload.date ?? null,
        payload.location ?? null,
        payload.total_seats ?? null,
        payload.price ?? null,
        availableSeats,
        id,
      ],
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventFromDB = async (id: number, user: User) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event = (await client.query("SELECT * FROM events WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (user.role !== "organizer" || event.organizer_id !== user.id) throw new AppError(403, "Forbidden");
    const bookings = await client.query("SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1", [id]);
    if (bookings.rows.length) throw new AppError(400, "Cannot delete event with confirmed bookings");
    await client.query("DELETE FROM events WHERE id = $1", [id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
export const eventService = { createEventIntoDB, getAllEventsFromDB, getSingleEventFromDB, updateEventFromDB, deleteEventFromDB };
