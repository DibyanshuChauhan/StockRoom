import { useEffect, useState } from "react";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loading from "../components/Loading.jsx";
import { getReportSummary } from "../services/reportService.js";
import formatCurrency from "../utils/formatCurrency.js";

function monthLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? String(value)
    : new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
      }).format(date);
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getReportSummary({ signal: controller.signal })
      .then(setSummary)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);
  const monthlyRevenue = summary?.monthlyRevenue || [];
  const topProducts = summary?.topProducts || [];
  const lowStockProducts = summary?.lowStockProducts || [];

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p>Revenue trends and inventory signals from your database.</p>
        </div>
        <button className="button button-quiet" onClick={refresh}>
          ↻ Refresh
        </button>
      </div>
      {loading ? (
        <Loading label="Loading dashboard…" />
      ) : error ? (
        <ErrorMessage error={error} onRetry={refresh} />
      ) : !monthlyRevenue.length &&
        !topProducts.length &&
        !lowStockProducts.length ? (
        <EmptyState
          title="No dashboard data yet"
          message="Sales and stock summary data will appear as your store is used."
        />
      ) : (
        <div className="dashboard-grid">
          <section className="panel dashboard-card revenue-card">
            <div className="panel-heading">
              <div>
                <h2>Monthly revenue</h2>
                <p>Paid orders, grouped by month</p>
              </div>
              <span className="metric-icon">↗</span>
            </div>
            {monthlyRevenue.length === 0 ? (
              <div className="inline-empty">No paid revenue recorded.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th className="text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRevenue.map((row, index) => (
                      <tr key={`${row.month}-${index}`}>
                        <td>{monthLabel(row.month)}</td>
                        <td className="text-right">
                          <strong>{formatCurrency(row.revenue)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="panel dashboard-card">
            <div className="panel-heading">
              <div>
                <h2>Top 5 products</h2>
                <p>Ranked by paid-order revenue</p>
              </div>
              <span className="metric-icon">★</span>
            </div>
            {topProducts.length === 0 ? (
              <div className="inline-empty">No product revenue recorded.</div>
            ) : (
              <ol className="rank-list">
                {topProducts.map((product, index) => (
                  <li key={product.id}>
                    <span className="rank-number">{index + 1}</span>
                    <span className="rank-name">{product.name}</span>
                    <strong>{formatCurrency(product.revenue)}</strong>
                  </li>
                ))}
              </ol>
            )}
            <p className="field-note">
              The API returns revenue, not quantity sold.
            </p>
          </section>
          <section className="panel dashboard-card">
            <div className="panel-heading">
              <div>
                <h2>Low stock</h2>
                <p>Products with fewer than 10 units</p>
              </div>
              <span className="metric-icon metric-warning">!</span>
            </div>
            {lowStockProducts.length === 0 ? (
              <div className="inline-empty">No low-stock products.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th className="text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStockProducts.map((product) => (
                      <tr key={product.id}>
                        <td>{product.name}</td>
                        <td className="text-right">
                          <span className="stock-pill stock-low">
                            {product.stock} units
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="field-note">
              Category is not included in the summary response.
            </p>
          </section>
        </div>
      )}
    </section>
  );
}
