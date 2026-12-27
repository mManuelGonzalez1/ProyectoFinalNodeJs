import { Router } from "express";
import {
  getBookingsById,
  createBooking,
  addServiceToBooking,
} from "../controllers/bookings.controllers.js";
import { validateRequest } from "../middlewares/validation.middleware.js";
import {
  bookingIdParamSchema,
  bookingServiceParamsSchema,
  createBookingSchema,
} from "../schemas/booking.schema.js";

const router = Router();

router.get(
  "/:bid",
  validateRequest({ params: bookingIdParamSchema }),
  getBookingsById,
);

router.post(
  "/",
  validateRequest({ body: createBookingSchema }),
  createBooking,
);

router.post(
  "/:bid/services/:sid",
  validateRequest({ params: bookingServiceParamsSchema }),
  addServiceToBooking,
);

export default router;
