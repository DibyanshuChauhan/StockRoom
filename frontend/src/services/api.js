const configuredUrl = import.meta.env.VITE_API_URL || "/api";
const API_BASE_URL = configuredUrl.replace(/\/$/, "");

export async function apiRequest(path, { signal, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    const networkError = new Error(
      `Could not reach the StockRoom API at ${API_BASE_URL}. Check that the backend is running.`,
    );
    networkError.cause = error;
    throw networkError;
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : null;
  if (!response.ok) {
    const error = new Error(
      payload?.error || `Request failed with status ${response.status}.`,
    );
    error.status = response.status;
    error.product = payload?.product;
    error.details = payload?.details;
    throw error;
  }
  return payload;
}

export const jsonBody = (value) => JSON.stringify(value);
