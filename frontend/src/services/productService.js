import { apiRequest, jsonBody } from "./api.js";

export function getProducts(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "")
      query.set(key, value);
  }
  return apiRequest(`/products${query.size ? `?${query}` : ""}`, { signal });
}

export function createProduct(product) {
  return apiRequest("/products", { method: "POST", body: jsonBody(product) });
}

export function updateProduct(id, changes) {
  return apiRequest(`/products/${id}`, {
    method: "PATCH",
    body: jsonBody(changes),
  });
}
