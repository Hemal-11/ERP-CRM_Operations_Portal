import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/role.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createProductSchema,
  createStockMovementSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from "./product.validation";
import * as productController from "./product.controller";

export const productRouter = Router();

productRouter.use(authenticate);

const canManage = authorize(Role.ADMIN, Role.WAREHOUSE);

productRouter.get("/", validate({ query: listProductsQuerySchema }), productController.listProducts);
productRouter.get("/:id", productController.getProduct);
productRouter.post("/", canManage, validate({ body: createProductSchema }), productController.createProduct);
productRouter.put(
  "/:id",
  canManage,
  validate({ body: updateProductSchema }),
  productController.updateProduct
);
productRouter.get("/:id/stock-movements", productController.listStockMovements);
productRouter.post(
  "/:id/stock-movements",
  canManage,
  validate({ body: createStockMovementSchema }),
  productController.createStockMovement
);
