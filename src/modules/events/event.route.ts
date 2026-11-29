import { Router } from "express";
import { eventController } from "./event.controller";

const router = Router();

// POST /api/v1/events
router.post("/", eventController.createEvent);

// GET /api/v1/events
router.get("/", eventController.getAllEvents);

export const eventRoute = router;