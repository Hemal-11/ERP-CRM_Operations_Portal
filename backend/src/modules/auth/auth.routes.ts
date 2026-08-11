import { Router } from "express";
import { Role } from "@prisma/client";
import { validate } from "../../middleware/validate.middleware";
import { authenticate } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/role.middleware";
import { createUserSchema, loginSchema } from "./auth.validation";
import * as authController from "./auth.controller";

export const authRouter = Router();

authRouter.post("/login", validate({ body: loginSchema }), authController.login);
authRouter.get("/me", authenticate, authController.me);

// Admin-only user provisioning (no self-registration in this app).
authRouter.post(
  "/users",
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createUserSchema }),
  authController.createUser
);
