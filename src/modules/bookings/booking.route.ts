import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth";

const router = Router();

router.post("/", auth(), bookingController.bookTickets);

router.get("/", auth(), bookingController.getUserBookings);

router.patch(
  "/:id/cancel",
  auth(),
  bookingController.cancelBooking,
);

export const bookingRoute = router;
