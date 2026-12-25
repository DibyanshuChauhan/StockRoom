import { apiRequest } from "./api.js";

export function getCategories({ signal } = {}) {
  return apiRequest("/categories", { signal });
}
