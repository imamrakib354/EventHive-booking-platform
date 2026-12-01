import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/events/event.route";
import { bookingRoute } from "./modules/bookings/booking.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
import cookieParser from "cookie-parser";
import cors from "cors";
import { initDB } from "./db/db";

const app: Application = express();
app.use(cors(process.env.FRONTEND_URL
  ? { origin: process.env.FRONTEND_URL, credentials: true }
  : undefined));
app.use(cookieParser());

// Vercel does not run the local server startup function.
if (process.env.VERCEL) {
  let initialization: Promise<void> | undefined;
  app.use(async (_req, _res, next) => {
    try {
      initialization ??= initDB();
      await initialization;
      next();
    } catch (error) {
      initialization = undefined;
      next(error);
    }
  });
}

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute)
app.use("/api/v1/bookings", bookingRoute);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "PH",
  });
});

app.use(globalErrorHandler);

export default app;
