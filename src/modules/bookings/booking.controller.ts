import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

// Temporary attendee ID for local testing
const attendee_id = 2;

// Book Event Tickets
const bookTickets = async (req: Request, res: Response) => {
  try {
    const result = await bookingService.bookTicketsIntoDB(req.body, attendee_id);

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Get User Bookings
const getUserBookings = async (req: Request, res: Response) => {
  try {
    const result = await bookingService.getUserBookingsFromDB(attendee_id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Cancel Booking
const cancelBooking = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const result = await bookingService.cancelBookingInDB(id, attendee_id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const bookingController = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};
