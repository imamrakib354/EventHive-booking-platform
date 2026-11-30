import type { Request, Response } from "express";
import { eventService } from "./event.service";

// Create Event
const createEvent = async (req: Request, res: Response) => {
  try {
    const result = await eventService.createEventIntoDB(req.body);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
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

// Get All Events
const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;

    const result = await eventService.getAllEventsFromDB(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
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

// Get Single Event
const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const result = await eventService.getSingleEventFromDB(id);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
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

// Update Event
const updateEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const result = await eventService.updateEventFromDB(
      id,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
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

// Delete Event
const deleteEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    await eventService.deleteEventFromDB(id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
