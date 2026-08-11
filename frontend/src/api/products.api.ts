import { apiClient } from "./client";
import { ApiItemResponse, ApiListResponse, Product, StockMovement } from "../types";

export interface ListProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  lowStockOnly?: boolean;
}

export async function listProducts(params: ListProductsParams = {}) {
  const { data } = await apiClient.get<ApiListResponse<Product>>("/products", { params });
  return data;
}

export async function getProduct(id: string) {
  const { data } = await apiClient.get<ApiItemResponse<Product>>(`/products/${id}`);
  return data.data;
}

// Distinct from Product: unitPrice/currentStock/minStockAlert are numbers on
// write, but come back as string/number from the API's serialized Decimal fields.
export interface ProductInput {
  name?: string;
  sku?: string;
  category?: string;
  unitPrice?: number;
  currentStock?: number;
  minStockAlert?: number;
  location?: string;
}

export async function createProduct(input: ProductInput) {
  const { data } = await apiClient.post<ApiItemResponse<Product>>("/products", input);
  return data.data;
}

export async function updateProduct(id: string, input: ProductInput) {
  const { data } = await apiClient.put<ApiItemResponse<Product>>(`/products/${id}`, input);
  return data.data;
}

export async function listStockMovements(productId: string) {
  const { data } = await apiClient.get<ApiItemResponse<StockMovement[]>>(
    `/products/${productId}/stock-movements`
  );
  return data.data;
}

export async function createStockMovement(
  productId: string,
  input: { quantityChanged: number; movementType: "IN" | "OUT"; reason: string }
) {
  const { data } = await apiClient.post<ApiItemResponse<StockMovement>>(
    `/products/${productId}/stock-movements`,
    input
  );
  return data.data;
}
