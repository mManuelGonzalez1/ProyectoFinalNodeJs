import { z } from "zod";
import { objectIdSchema } from "./service.schema.js";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener formato YYYY-MM-DD")
  .refine((date) => {
    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }, "La fecha no es valida");

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "La hora debe tener formato HH:mm");

export const createBookingSchema = z
  .object({
    clientName: z.string().trim().min(1, "El nombre es obligatorio"),
    clientEmail: z.email("El correo electronico no es valido"),
    date: dateSchema,
    time: timeSchema,
  })
  .strict();

export const bookingIdParamSchema = z.object({
  bid: objectIdSchema,
});

export const bookingServiceParamsSchema = z.object({
  bid: objectIdSchema,
  sid: objectIdSchema,
});
