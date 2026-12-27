import { Router } from "express";
import {
  getAllServices,
  getServiceId,
  createService,
  updateServices,
  removeService,
} from "../controllers/services.controllers.js";
import { validateRequest } from "../middlewares/validation.middleware.js";
import {
  createServiceSchema,
  servicesQuerySchema,
  serviceIdParamSchema,
  updateServiceSchema,
} from "../schemas/service.schema.js";

const router = Router();

router.get(
  "/",
  validateRequest({ query: servicesQuerySchema }),
  getAllServices,
);

router.get(
  "/:sid",
  validateRequest({ params: serviceIdParamSchema }),
  getServiceId,
);

router.post(
  "/",
  validateRequest({ body: createServiceSchema }),
  createService,
);

router.put(
  "/:sid",
  validateRequest({ params: serviceIdParamSchema, body: updateServiceSchema }),
  updateServices,
);

router.delete(
  "/:sid",
  validateRequest({ params: serviceIdParamSchema }),
  removeService,
);

export default router;
