import { z } from "zod";
import { CustomerStatus, CustomerType } from "@prisma/client";
import { paginationSchema } from "../../utils/pagination";

export const createCustomerSchema = z.object({
  name: z.string().min(1),
  mobile: z.string().min(1),
  email: z.string().email().optional(),
  businessName: z.string().optional(),
  gstNumber: z.string().optional(),
  customerType: z.nativeEnum(CustomerType).default(CustomerType.RETAIL),
  address: z.string().optional(),
  status: z.nativeEnum(CustomerStatus).default(CustomerStatus.LEAD),
  followUpDate: z.coerce.date().optional(),
  notes: z.string().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const listCustomersQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  status: z.nativeEnum(CustomerStatus).optional(),
  customerType: z.nativeEnum(CustomerType).optional(),
  // Follow-ups due on or before this date, e.g. "today" for a dashboard widget.
  followUpDueBy: z.coerce.date().optional(),
});

export const addFollowUpSchema = z.object({
  note: z.string().min(1),
  followUpDate: z.coerce.date().optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
export type AddFollowUpInput = z.infer<typeof addFollowUpSchema>;
