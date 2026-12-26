import { apiRequest, jsonBody } from "./api.js";

export function getOrders({ limit = 50, offset = 0, signal } = {}) {
  const query = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return apiRequest(`/orders?${query}`, { signal });
}

export function getOrder(id, { signal } = {}) {
  return apiRequest(`/orders/${id}`, { signal });
}

export function createOrder(order) {
  return apiRequest("/orders", { method: "POST", body: jsonBody(order) });
}

export function updateOrderStatus(id, status) {
  return apiRequest(`/orders/${id}/status`, {
    method: "PATCH",
    body: jsonBody({ status }),
  });
}
