import { apiRequest } from "./api.js";

export function getReportSummary({ signal } = {}) {
  return apiRequest("/reports/summary", { signal });
}
