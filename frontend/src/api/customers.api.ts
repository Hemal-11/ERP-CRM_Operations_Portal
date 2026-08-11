import { apiClient } from "./client";
import { ApiItemResponse, ApiListResponse, Customer, FollowUp } from "../types";

export interface ListCustomersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: Customer["status"];
  customerType?: Customer["customerType"];
  followUpDueBy?: string;
}

export async function listCustomers(params: ListCustomersParams = {}) {
  const { data } = await apiClient.get<ApiListResponse<Customer>>("/customers", { params });
  return data;
}

export async function getCustomer(id: string) {
  const { data } = await apiClient.get<ApiItemResponse<Customer>>(`/customers/${id}`);
  return data.data;
}

export type CustomerInput = Partial<
  Omit<Customer, "id" | "createdAt" | "updatedAt" | "followUps">
>;

export async function createCustomer(input: CustomerInput) {
  const { data } = await apiClient.post<ApiItemResponse<Customer>>("/customers", input);
  return data.data;
}

export async function updateCustomer(id: string, input: CustomerInput) {
  const { data } = await apiClient.put<ApiItemResponse<Customer>>(`/customers/${id}`, input);
  return data.data;
}

export async function addFollowUp(id: string, note: string, followUpDate?: string) {
  const { data } = await apiClient.post<ApiItemResponse<FollowUp>>(`/customers/${id}/follow-ups`, {
    note,
    followUpDate,
  });
  return data.data;
}
