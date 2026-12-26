import { apiRequest } from "./api.js";

export function getCustomers({
  search = "",
  limit = 50,
  offset = 0,
  signal,
} = {}) {
  const query = new URLSearchParams({
    search,
    limit: String(limit),
    offset: String(offset),
  });
  return apiRequest(`/customers?${query}`, { signal });
}
