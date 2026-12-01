import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/events/event.route";
import { bookingRoute } from "./modules/bookings/booking.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
import cors from "cors";

const app: Application = express();
app.use(cors());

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
