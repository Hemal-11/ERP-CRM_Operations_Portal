import { apiClient } from "./client";
import { ApiItemResponse, ApiListResponse, Challan, ChallanStatus } from "../types";

export interface ListChallansParams {
  page?: number;
  limit?: number;
  status?: ChallanStatus;
  customerId?: string;
}

export async function listChallans(params: ListChallansParams = {}) {
  const { data } = await apiClient.get<ApiListResponse<Challan>>("/challans", { params });
  return data;
}

export async function getChallan(id: string) {
  const { data } = await apiClient.get<ApiItemResponse<Challan>>(`/challans/${id}`);
  return data.data;
}

export interface ChallanItemInput {
  productId: string;
  quantity: number;
}

export async function createChallan(customerId: string, items: ChallanItemInput[]) {
  const { data } = await apiClient.post<ApiItemResponse<Challan>>("/challans", { customerId, items });
  return data.data;
}

export async function updateChallan(
  id: string,
  input: { customerId?: string; items?: ChallanItemInput[] }
) {
  const { data } = await apiClient.put<ApiItemResponse<Challan>>(`/challans/${id}`, input);
  return data.data;
}

export async function confirmChallan(id: string) {
  const { data } = await apiClient.post<ApiItemResponse<Challan>>(`/challans/${id}/confirm`);
  return data.data;
}

export async function cancelChallan(id: string) {
  const { data } = await apiClient.post<ApiItemResponse<Challan>>(`/challans/${id}/cancel`);
  return data.data;
}

export async function downloadInvoicePdf(id: string, challanNumber: string) {
  const response = await apiClient.get(`/challans/${id}/invoice`, { responseType: "blob" });
  const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${challanNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
