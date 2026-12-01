import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth";

const router = Router();

router.post("/", auth("attendee"), bookingController.bookTickets);

router.get("/", auth("attendee"), bookingController.getUserBookings);

router.patch(
  "/:id/cancel",
  auth("attendee"),
  bookingController.cancelBooking,
);

export const bookingRoute = router;
