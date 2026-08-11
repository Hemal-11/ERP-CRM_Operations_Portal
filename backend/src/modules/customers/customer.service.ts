import { Prisma } from "@prisma/client";
import { prisma } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { buildPaginationMeta, toSkipTake } from "../../utils/pagination";
import {
  AddFollowUpInput,
  CreateCustomerInput,
  ListCustomersQuery,
  UpdateCustomerInput,
} from "./customer.validation";

export async function listCustomers(query: ListCustomersQuery) {
  const where: Prisma.CustomerWhereInput = {
    ...(query.status && { status: query.status }),
    ...(query.customerType && { customerType: query.customerType }),
    ...(query.search && {
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { mobile: { contains: query.search, mode: "insensitive" } },
        { businessName: { contains: query.search, mode: "insensitive" } },
      ],
    }),
    ...(query.followUpDueBy && {
      followUpDate: { not: null, lte: query.followUpDueBy },
    }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.customer.findMany({ where, orderBy: { createdAt: "desc" }, ...toSkipTake(query) }),
    prisma.customer.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(query, total) };
}

export async function getCustomerById(id: string) {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { followUps: { orderBy: { createdAt: "desc" } } },
  });
  if (!customer) throw ApiError.notFound("Customer not found");
  return customer;
}

export async function createCustomer(input: CreateCustomerInput) {
  return prisma.customer.create({ data: input });
}

export async function updateCustomer(id: string, input: UpdateCustomerInput) {
  await getCustomerById(id);
  return prisma.customer.update({ where: { id }, data: input });
}

export async function addFollowUp(customerId: string, createdById: string, input: AddFollowUpInput) {
  await getCustomerById(customerId);
  return prisma.followUp.create({
    data: {
      customerId,
      createdById,
      note: input.note,
      followUpDate: input.followUpDate,
    },
  });
}
