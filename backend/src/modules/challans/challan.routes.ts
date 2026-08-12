import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/role.middleware";
import { validate } from "../../middleware/validate.middleware";
import { createChallanSchema, listChallansQuerySchema, updateChallanSchema } from "./challan.validation";
import * as challanController from "./challan.controller";

export const challanRouter = Router();

challanRouter.use(authenticate);

const canManage = authorize(Role.ADMIN, Role.SALES);

challanRouter.get("/", validate({ query: listChallansQuerySchema }), challanController.listChallans);
challanRouter.get("/:id", challanController.getChallan);
challanRouter.get("/:id/invoice", challanController.downloadInvoice);
challanRouter.post("/", canManage, validate({ body: createChallanSchema }), challanController.createChallan);
challanRouter.put(
  "/:id",
  canManage,
  validate({ body: updateChallanSchema }),
  challanController.updateChallan
);
challanRouter.post("/:id/confirm", canManage, challanController.confirmChallan);
challanRouter.post("/:id/cancel", canManage, challanController.cancelChallan);
