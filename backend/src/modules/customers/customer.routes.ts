import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/role.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  addFollowUpSchema,
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
} from "./customer.validation";
import * as customerController from "./customer.controller";

export const customerRouter = Router();

customerRouter.use(authenticate);

const canManage = authorize(Role.ADMIN, Role.SALES);

customerRouter.get("/", validate({ query: listCustomersQuerySchema }), customerController.listCustomers);
customerRouter.get("/:id", customerController.getCustomer);
customerRouter.post("/", canManage, validate({ body: createCustomerSchema }), customerController.createCustomer);
customerRouter.put(
  "/:id",
  canManage,
  validate({ body: updateCustomerSchema }),
  customerController.updateCustomer
);
customerRouter.post(
  "/:id/follow-ups",
  canManage,
  validate({ body: addFollowUpSchema }),
  customerController.addFollowUp
);
