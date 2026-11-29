import type { Request, Response } from "express";
import { eventService } from "./event.service";

// Create Event
const createEvent = async (req: Request, res: Response) => {
  try {
    // Temporary organizer ID for local testing
    const organizerId = 1;

    const result = await eventService.createEventIntoDB(
      req.body,
      organizerId,
    );

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Get All Events
const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;

    const result = await eventService.getAllEventsFromDB(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
};