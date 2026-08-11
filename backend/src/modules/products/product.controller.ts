import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import * as productService from "./product.service";
import { ListProductsQuery } from "./product.validation";

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listProducts(req.query as unknown as ListProductsQuery);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProductById(req.params.id);
  res.status(200).json({ success: true, data: product });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ success: true, data: product });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.status(200).json({ success: true, data: product });
});

export const listStockMovements = asyncHandler(async (req: Request, res: Response) => {
  const movements = await productService.listStockMovements(req.params.id);
  res.status(200).json({ success: true, data: movements });
});

export const createStockMovement = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const movement = await productService.createStockMovement(req.params.id, req.user.id, req.body);
  res.status(201).json({ success: true, data: movement });
});
