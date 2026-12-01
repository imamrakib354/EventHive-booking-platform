import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";

const router = Router();

router.post("/", auth("organizer"), eventController.createEvent);

router.get("/", eventController.getAllEvents);

router.get("/:id", eventController.getSingleEvent);

router.patch("/:id", auth(), eventController.updateEvent);

router.delete("/:id", auth(), eventController.deleteEvent);

export const eventRoute = router;
