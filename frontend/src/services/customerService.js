import { apiRequest } from "./api.js";

export function getCustomers({ signal } = {}) {
  return apiRequest("/customers", { signal });
}
