import { apiClient } from "./client";
import { ApiItemResponse, AuthUser } from "../types";

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export async function login(email: string, password: string) {
  const { data } = await apiClient.post<ApiItemResponse<LoginResponse>>("/auth/login", {
    email,
    password,
  });
  return data.data;
}

export async function getMe() {
  const { data } = await apiClient.get<ApiItemResponse<AuthUser>>("/auth/me");
  return data.data;
}
