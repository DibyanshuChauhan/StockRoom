import { apiRequest, jsonBody } from "./api.js";

export function getOrders({ signal } = {}) {
  return apiRequest("/orders", { signal });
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
