import { ChallanStatus, MovementType, Prisma } from "@prisma/client";
import { prisma } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { buildPaginationMeta, toSkipTake } from "../../utils/pagination";
import { CreateChallanInput, ListChallansQuery, UpdateChallanInput } from "./challan.validation";

export type ChallanWithRelations = Prisma.ChallanGetPayload<{
  include: { customer: true; items: true; createdBy: { select: { id: true; name: true } } };
}>;

async function generateChallanNumber(tx: Prisma.TransactionClient) {
  const year = new Date().getFullYear();
  const count = await tx.challan.count();
  return `CH-${year}-${String(count + 1).padStart(5, "0")}`;
}

async function buildItemsData(tx: Prisma.TransactionClient, items: CreateChallanInput["items"]) {
  const productIds = items.map((item) => item.productId);
  const products = await tx.product.findMany({ where: { id: { in: productIds } } });

  return items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
      throw ApiError.badRequest(`Product ${item.productId} not found`);
    }
    return {
      productId: product.id,
      productNameSnapshot: product.name,
      productSkuSnapshot: product.sku,
      unitPriceSnapshot: product.unitPrice,
      quantity: item.quantity,
    };
  });
}

export async function listChallans(query: ListChallansQuery) {
  const where: Prisma.ChallanWhereInput = {
    ...(query.status && { status: query.status }),
    ...(query.customerId && { customerId: query.customerId }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.challan.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { customer: true, items: true },
      ...toSkipTake(query),
    }),
    prisma.challan.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(query, total) };
}

export async function getChallanById(id: string) {
  const challan = await prisma.challan.findUnique({
    where: { id },
    include: { customer: true, items: true, createdBy: { select: { id: true, name: true } } },
  });
  if (!challan) throw ApiError.notFound("Challan not found");
  return challan;
}

export async function createChallan(createdById: string, input: CreateChallanInput) {
  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({ where: { id: input.customerId } });
    if (!customer) throw ApiError.badRequest("Customer not found");

    const itemsData = await buildItemsData(tx, input.items);
    const totalQuantity = itemsData.reduce((sum, item) => sum + item.quantity, 0);
    const challanNumber = await generateChallanNumber(tx);

    return tx.challan.create({
      data: {
        challanNumber,
        customerId: input.customerId,
        createdById,
        totalQuantity,
        status: ChallanStatus.DRAFT,
        items: { create: itemsData },
      },
      include: { items: true, customer: true },
    });
  });
}

// Only DRAFT challans may be edited — once CONFIRMED, stock has already moved,
// so line items become historical record rather than something to mutate.
export async function updateChallan(id: string, input: UpdateChallanInput) {
  return prisma.$transaction(async (tx) => {
    const challan = await tx.challan.findUnique({ where: { id } });
    if (!challan) throw ApiError.notFound("Challan not found");
    if (challan.status !== ChallanStatus.DRAFT) {
      throw ApiError.badRequest("Only draft challans can be edited");
    }

    let itemsData;
    let totalQuantity: number | undefined;
    if (input.items) {
      itemsData = await buildItemsData(tx, input.items);
      totalQuantity = itemsData.reduce((sum, item) => sum + item.quantity, 0);
      await tx.challanItem.deleteMany({ where: { challanId: id } });
    }

    return tx.challan.update({
      where: { id },
      data: {
        ...(input.customerId && { customerId: input.customerId }),
        ...(totalQuantity !== undefined && { totalQuantity }),
        ...(itemsData && { items: { create: itemsData } }),
      },
      include: { items: true, customer: true },
    });
  });
}

// Confirms a draft challan: validates stock availability for every line, then
// atomically decrements product stock, logs an OUT stock movement per line,
// and flips the challan to CONFIRMED. All-or-nothing via a single transaction
// so stock can never go negative and partial confirmations can't happen.
export async function confirmChallan(id: string, confirmedById: string) {
  return prisma.$transaction(async (tx) => {
    const challan = await tx.challan.findUnique({ where: { id }, include: { items: true } });
    if (!challan) throw ApiError.notFound("Challan not found");
    if (challan.status !== ChallanStatus.DRAFT) {
      throw ApiError.badRequest(`Only draft challans can be confirmed (current status: ${challan.status})`);
    }

    for (const item of challan.items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product) throw ApiError.badRequest(`Product ${item.productNameSnapshot} no longer exists`);
      if (product.currentStock < item.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for ${product.name}: have ${product.currentStock}, need ${item.quantity}`
        );
      }

      await tx.product.update({
        where: { id: product.id },
        data: { currentStock: product.currentStock - item.quantity },
      });

      await tx.stockMovement.create({
        data: {
          productId: product.id,
          quantityChanged: item.quantity,
          movementType: MovementType.OUT,
          reason: `Challan ${challan.challanNumber} confirmed`,
          createdById: confirmedById,
        },
      });
    }

    return tx.challan.update({
      where: { id },
      data: { status: ChallanStatus.CONFIRMED },
      include: { items: true, customer: true },
    });
  });
}

// Draft challans never touched stock, so cancelling one is a plain status flip.
// Cancelling a CONFIRMED challan restores stock: each line gets a compensating
// IN movement so the audit trail shows the original OUT and the reversal.
export async function cancelChallan(id: string, cancelledById: string) {
  return prisma.$transaction(async (tx) => {
    const challan = await tx.challan.findUnique({ where: { id }, include: { items: true } });
    if (!challan) throw ApiError.notFound("Challan not found");
    if (challan.status === ChallanStatus.CANCELLED) {
      throw ApiError.badRequest("Challan is already cancelled");
    }

    if (challan.status === ChallanStatus.CONFIRMED) {
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { increment: item.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantityChanged: item.quantity,
            movementType: MovementType.IN,
            reason: `Challan ${challan.challanNumber} cancelled - stock restored`,
            createdById: cancelledById,
          },
        });
      }
    }

    return tx.challan.update({
      where: { id },
      data: { status: ChallanStatus.CANCELLED },
      include: { items: true, customer: true },
    });
  });
}
