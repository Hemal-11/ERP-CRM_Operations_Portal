import { z } from "zod";
import { MovementType } from "@prisma/client";
import { paginationSchema } from "../../utils/pagination";

export const createProductSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  category: z.string().optional(),
  unitPrice: z.coerce.number().nonnegative(),
  currentStock: z.coerce.number().int().nonnegative().default(0),
  minStockAlert: z.coerce.number().int().nonnegative().default(0),
  location: z.string().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const listProductsQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  category: z.string().optional(),
  lowStockOnly: z.coerce.boolean().optional(),
});

// Manual stock adjustment, e.g. warehouse correcting a count or recording inbound stock.
// Sales-driven OUT movements from confirmed challans are created internally by the challan service (TODO).
export const createStockMovementSchema = z.object({
  quantityChanged: z.coerce.number().int().positive(),
  movementType: z.nativeEnum(MovementType),
  reason: z.string().min(1),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type CreateStockMovementInput = z.infer<typeof createStockMovementSchema>;
