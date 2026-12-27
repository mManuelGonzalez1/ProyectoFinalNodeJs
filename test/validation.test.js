import test from "node:test";
import assert from "node:assert/strict";
import {
  createServiceSchema,
  serviceIdParamSchema,
  servicesQuerySchema,
  updateServiceSchema,
} from "../src/schemas/service.schema.js";
import {
  bookingIdParamSchema,
  bookingServiceParamsSchema,
  createBookingSchema,
} from "../src/schemas/booking.schema.js";

const validService = {
  name: "Consulta",
  description: "Atencion general",
  duration: 30,
  price: 25,
  category: "General",
  available: true,
};

test("valida la creación de un servicio", () => {
  assert.equal(createServiceSchema.safeParse(validService).success, true);
  assert.equal(
    createServiceSchema.safeParse({ ...validService, duration: 0 }).success,
    false,
  );
});

test("rechaza una actualización vacía o campos no permitidos", () => {
  assert.equal(updateServiceSchema.safeParse({}).success, false);
  assert.equal(updateServiceSchema.safeParse({ price: 30 }).success, true);
  assert.equal(updateServiceSchema.safeParse({ _id: "nuevo" }).success, false);
});

test("aplica valores predeterminados y límites a consultas", () => {
  const result = servicesQuerySchema.parse({});
  assert.equal(result.page, 1);
  assert.equal(result.limit, 10);
  assert.equal(result.sortBy, "price");
  assert.equal(result.order, "asc");
  assert.equal(servicesQuerySchema.safeParse({ limit: 101 }).success, false);
});

test("valida reservas, fechas, horas e ObjectIds", () => {
  assert.equal(
    createBookingSchema.safeParse({
      clientName: "Ana",
      clientEmail: "ana@example.com",
      date: "2026-10-10",
      time: "10:30",
    }).success,
    true,
  );
  assert.equal(
    createBookingSchema.safeParse({
      clientName: "Ana",
      clientEmail: "correo-invalido",
      date: "2026-02-30",
      time: "25:00",
    }).success,
    false,
  );

  const id = "507f1f77bcf86cd799439011";
  assert.equal(serviceIdParamSchema.safeParse({ sid: id }).success, true);
  assert.equal(bookingIdParamSchema.safeParse({ bid: id }).success, true);
  assert.equal(
    bookingServiceParamsSchema.safeParse({ bid: id, sid: id }).success,
    true,
  );
  assert.equal(serviceIdParamSchema.safeParse({ sid: "invalido" }).success, false);
});
