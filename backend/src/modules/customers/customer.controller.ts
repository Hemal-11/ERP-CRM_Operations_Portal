import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import * as customerService from "./customer.service";
import { ListCustomersQuery } from "./customer.validation";

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const result = await customerService.listCustomers(req.query as unknown as ListCustomersQuery);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
});

export const getCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await customerService.getCustomerById(req.params.id);
  res.status(200).json({ success: true, data: customer });
});

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await customerService.createCustomer(req.body);
  res.status(201).json({ success: true, data: customer });
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body);
  res.status(200).json({ success: true, data: customer });
});

export const addFollowUp = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const followUp = await customerService.addFollowUp(req.params.id, req.user.id, req.body);
  res.status(201).json({ success: true, data: followUp });
});
