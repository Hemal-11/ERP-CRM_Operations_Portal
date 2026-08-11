import { Role } from "../types";

// Mirrors the `authorize(...)` checks on the backend routes.
export function canManageCustomers(role?: Role) {
  return role === "ADMIN" || role === "SALES";
}

export function canManageProducts(role?: Role) {
  return role === "ADMIN" || role === "WAREHOUSE";
}

export function canManageChallans(role?: Role) {
  return role === "ADMIN" || role === "SALES";
}
