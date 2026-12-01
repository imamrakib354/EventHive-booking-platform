import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../middleware/globalErrorHandler";
import sendResponse from "../../utils/sendResponse";

const positiveId = (value: unknown, field = "id") => {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
    throw new AppError(400, field === "tickets_booked" ? "Must be at least 1" : `Invalid ${field}`, field);
  }
  return id;
};

const bookTickets = async (req: Request, res: Response) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    throw new AppError(400, "Invalid request body", "body");
  }
  const { event_id, tickets_booked } = req.body;
  if (typeof event_id !== "number") throw new AppError(400, "Invalid event_id", "event_id");
  if (typeof tickets_booked !== "number") throw new AppError(400, "Must be at least 1", "tickets_booked");
  const result = await bookingService.bookTicketsIntoDB(
    { event_id: positiveId(event_id, "event_id"), tickets_booked: positiveId(tickets_booked, "tickets_booked") },
    req.user.id,
  );
  sendResponse(res, { statusCode: 201, success: true, message: "Tickets booked successfully", data: result });
};
const getUserBookings = async (req: Request, res: Response) => {
  const result = await bookingService.getUserBookingsFromDB(req.user.id);
  sendResponse(res, { statusCode: 200, success: true, message: "Bookings retrieved successfully", data: result });
};
const cancelBooking = async (req: Request, res: Response) => {
  const result = await bookingService.cancelBookingInDB(positiveId(req.params.id), req.user.id);
  sendResponse(res, { statusCode: 200, success: true, message: "Booking cancelled successfully", data: result });
};
export const bookingController = { bookTickets, getUserBookings, cancelBooking };
