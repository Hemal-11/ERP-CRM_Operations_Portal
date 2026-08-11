import { MovementType, Prisma } from "@prisma/client";
import { prisma } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { buildPaginationMeta, toSkipTake } from "../../utils/pagination";
import {
  CreateProductInput,
  CreateStockMovementInput,
  ListProductsQuery,
  UpdateProductInput,
} from "./product.validation";

export async function listProducts(query: ListProductsQuery) {
  const where: Prisma.ProductWhereInput = {
    ...(query.category && { category: query.category }),
    ...(query.search && {
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { sku: { contains: query.search, mode: "insensitive" } },
      ],
    }),
  };

  // currentStock <= minStockAlert is a column-to-column comparison, which
  // Prisma's `where` builder can't express — so for this filter we fetch all
  // matching rows and paginate in memory instead of at the DB level. Fine at
  // this app's scale (a distributor's product catalog, not millions of SKUs).
  if (query.lowStockOnly) {
    const allMatching = await prisma.product.findMany({ where, orderBy: { createdAt: "desc" } });
    const lowStock = allMatching.filter((p) => p.currentStock <= p.minStockAlert);
    const { skip, take } = toSkipTake(query);
    return {
      items: lowStock.slice(skip, skip + take),
      meta: buildPaginationMeta(query, lowStock.length),
    };
  }

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({ where, orderBy: { createdAt: "desc" }, ...toSkipTake(query) }),
    prisma.product.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(query, total) };
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw ApiError.notFound("Product not found");
  return product;
}

export async function createProduct(input: CreateProductInput) {
  return prisma.product.create({ data: input });
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  await getProductById(id);
  return prisma.product.update({ where: { id }, data: input });
}

export async function listStockMovements(productId: string) {
  await getProductById(productId);
  return prisma.stockMovement.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
  });
}

// Manual stock adjustment (e.g. warehouse recording inbound stock or a count correction).
export async function createStockMovement(
  productId: string,
  createdById: string,
  input: CreateStockMovementInput
) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) throw ApiError.notFound("Product not found");

    const delta = input.movementType === MovementType.IN ? input.quantityChanged : -input.quantityChanged;
    const nextStock = product.currentStock + delta;

    if (nextStock < 0) {
      throw ApiError.badRequest("Insufficient stock for this movement", {
        currentStock: product.currentStock,
        requested: input.quantityChanged,
      });
    }

    const movement = await tx.stockMovement.create({
      data: {
        productId,
        createdById,
        quantityChanged: input.quantityChanged,
        movementType: input.movementType,
        reason: input.reason,
      },
    });

    await tx.product.update({ where: { id: productId }, data: { currentStock: nextStock } });

    return movement;
  });
}
