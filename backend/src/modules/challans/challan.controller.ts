import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import * as challanService from "./challan.service";
import { buildInvoicePdf } from "./challan.pdf";
import { ListChallansQuery } from "./challan.validation";

export const listChallans = asyncHandler(async (req: Request, res: Response) => {
  const result = await challanService.listChallans(req.query as unknown as ListChallansQuery);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
});

export const getChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.getChallanById(req.params.id);
  res.status(200).json({ success: true, data: challan });
});

export const createChallan = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const challan = await challanService.createChallan(req.user.id, req.body);
  res.status(201).json({ success: true, data: challan });
});

export const updateChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.updateChallan(req.params.id, req.body);
  res.status(200).json({ success: true, data: challan });
});

export const confirmChallan = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const challan = await challanService.confirmChallan(req.params.id, req.user.id);
  res.status(200).json({ success: true, data: challan });
});

export const cancelChallan = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const challan = await challanService.cancelChallan(req.params.id, req.user.id);
  res.status(200).json({ success: true, data: challan });
});

export const downloadInvoice = asyncHandler(async (req: Request, res: Response) => {
  const challan = await challanService.getChallanById(req.params.id);
  const doc = buildInvoicePdf(challan);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${challan.challanNumber}.pdf"`);
  doc.pipe(res);
  doc.end();
});
