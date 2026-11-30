import { pool } from "../../db/db";
import type { IBooking } from "./booking.interface";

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
      throw new Error("Event not found");
    }
    if (event.organizer_id === attendee_id) {
      throw new Error("Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new Error("Event has already started");
    }
    if (event.available_seats < tickets_booked) {
      throw new Error("Insufficient available seats for this event");
    }

    const booking = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4::numeric * $3)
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

  return result.rows;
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
      throw new Error("Booking not found");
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
      throw new Error("Booking not found");
    }
    if (booking.attendee_id !== attendee_id) {
      throw new Error("Booking belongs to another user");
    }
    if (booking.status === "cancelled") {
      throw new Error("Booking is already cancelled");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new Error("Event has already started");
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
