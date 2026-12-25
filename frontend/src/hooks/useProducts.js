import { useCallback, useEffect, useState } from "react";
import { getProducts } from "../services/productService.js";

export default function useProducts(params, { debounceMs = 0 } = {}) {
  const [result, setResult] = useState({ data: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const query = new URLSearchParams(params).toString();
  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getProducts(
          Object.fromEntries(new URLSearchParams(query)),
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setResult(response);
      } catch (requestError) {
        if (requestError.name !== "AbortError" && !controller.signal.aborted)
          setError(requestError);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, debounceMs, reloadCount]);

  return { ...result, loading, error, reload };
}
