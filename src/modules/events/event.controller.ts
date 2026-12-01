import type { Request, Response } from "express";
import { eventService, validateEvent } from "./event.service";
import type { IEvent } from "./event.interface";
import { AppError } from "../../middleware/globalErrorHandler";
import sendResponse from "../../utils/sendResponse";

const positiveId = (value: unknown) => {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
    throw new AppError(400, "Invalid id", "id");
  }
  return id;
};

const createEvent = async (req: Request, res: Response) => {
  const data = validateEvent(req.body) as IEvent;
  const result = await eventService.createEventIntoDB(data, req.user.id);
  sendResponse(res, { statusCode: 201, success: true, message: "Event created successfully", data: result });
};
const getAllEvents = async (req: Request, res: Response) => {
  const search = req.query.search;
  if (search !== undefined && typeof search !== "string") {
    throw new AppError(400, "Invalid search", "search");
  }
  const result = await eventService.getAllEventsFromDB(search);
  sendResponse(res, { statusCode: 200, success: true, message: "Events retrieved successfully", data: result });
};
const getSingleEvent = async (req: Request, res: Response) => {
  const result = await eventService.getSingleEventFromDB(positiveId(req.params.id));
  sendResponse(res, { statusCode: 200, success: true, message: "Event retrieved successfully", data: result });
};
const updateEvent = async (req: Request, res: Response) => {
  const result = await eventService.updateEventFromDB(positiveId(req.params.id), req.body, req.user);
  sendResponse(res, { statusCode: 200, success: true, message: "Event updated successfully", data: result });
};
const deleteEvent = async (req: Request, res: Response) => {
  await eventService.deleteEventFromDB(positiveId(req.params.id), req.user);
  sendResponse(res, { statusCode: 200, success: true, message: "Event deleted successfully", data: null });
};
export const eventController = { createEvent, getAllEvents, getSingleEvent, updateEvent, deleteEvent };
