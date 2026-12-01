import { pool } from "../../db/db";
import type { IBooking } from "./booking.interface";
import { AppError } from "../../middleware/globalErrorHandler";

// Book Event Tickets
const bookTicketsIntoDB = async (payload: IBooking, attendee_id: number) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === attendee_id) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already started");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const booking = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3::integer, $4::numeric * $3::integer)
       RETURNING *`,
      [event_id, attendee_id, tickets_booked, event.price],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    await client.query("COMMIT");
    return booking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// Get User Bookings
const getUserBookingsFromDB = async (attendee_id: number) => {
  const result = await pool.query(
    `SELECT b.id,
            json_build_object(
              'id', e.id,
              'title', e.title,
              'date', e.date,
              'location', e.location
            ) AS event,
            b.tickets_booked, b.total_price, b.status, b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendee_id],
  );

  return result.rows.map((booking) => ({
    ...booking,
    event: { ...booking.event, date: new Date(booking.event.date).toISOString() },
  }));
};

// Cancel Booking
const cancelBookingInDB = async (id: number, attendee_id: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingLookup = await client.query(
      "SELECT event_id FROM bookings WHERE id = $1",
      [id],
    );
    if (bookingLookup.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }

    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [bookingLookup.rows[0].event_id],
    );
    const bookingResult = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [id],
    );
    const booking = bookingResult.rows[0];
    const event = eventResult.rows[0];

    if (!booking || !event) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== attendee_id) {
      throw new AppError(403, "Booking belongs to another user");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already started");
    }

    const result = await client.query(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id],
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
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

export const bookingService = {
  bookTicketsIntoDB,
  getUserBookingsFromDB,
  cancelBookingInDB,
};
