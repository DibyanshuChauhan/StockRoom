import { useCallback, useEffect, useState } from "react";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loading from "../components/Loading.jsx";
import Pagination from "../components/Pagination.jsx";
import {
  getOrder,
  getOrders,
  updateOrderStatus,
} from "../services/orderService.js";
import formatCurrency from "../utils/formatCurrency.js";

const PAGE_SIZE = 50;

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
}

export default function Orders() {
  const [pageData, setPageData] = useState({ data: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getOrders({
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      signal: controller.signal,
    })
      .then(setPageData)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refreshKey, page]);

  const orders = pageData.data;

  const openDetails = useCallback((id) => {
    setSelectedId(id);
    setDetail(null);
    setDetailError(null);
  }, []);

  useEffect(() => {
    if (selectedId === null) return undefined;
    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError(null);
    getOrder(selectedId, { signal: controller.signal })
      .then((order) => {
        if (!controller.signal.aborted) setDetail(order);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError" && !controller.signal.aborted)
          setDetailError(requestError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => controller.abort();
  }, [selectedId, detailRefreshKey]);

  async function changeStatus(order, status) {
    setActionError(null);
    setBusyId(order.id);
    try {
      await updateOrderStatus(order.id, status);
      refresh();
      if (selectedId === order.id) setDetailRefreshKey((key) => key + 1);
    } catch (requestError) {
      setActionError(requestError);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SALES</p>
          <h1>Orders</h1>
          <p>Order totals and status are supplied by the backend.</p>
        </div>
        <button className="button button-quiet" onClick={refresh}>
          ↻ Refresh
        </button>
      </div>
      <ErrorMessage error={error} onRetry={refresh} />
      <ErrorMessage error={actionError} />
      <div className="panel table-panel">
        {loading ? (
          <Loading label="Loading orders…" />
        ) : error ? null : orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            message="Orders you create will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.id}</strong>
                    </td>
                    <td>{order.customerName}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>
                      <span className={`status-pill status-${order.status}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>{formatCurrency(order.total)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="button button-small button-quiet"
                          onClick={() => openDetails(order.id)}
                        >
                          Details
                        </button>
                        {order.status === "pending" && (
                          <>
                            <button
                              className="button button-small button-secondary"
                              disabled={busyId === order.id}
                              onClick={() => changeStatus(order, "paid")}
                            >
                              Mark paid
                            </button>
                            <button
                              className="button button-small button-danger-quiet"
                              disabled={busyId === order.id}
                              onClick={() => changeStatus(order, "cancelled")}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && pageData.total > PAGE_SIZE && (
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={pageData.total}
            onPageChange={setPage}
          />
        )}
      </div>
      {selectedId !== null && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedId(null);
          }}
        >
          <section
            className="modal panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
          >
            <div className="panel-heading">
              <div>
                <p className="eyebrow">ORDER DETAILS</p>
                <h2 id="order-detail-title">Order #{selectedId}</h2>
              </div>
              <button
                className="button button-quiet button-small"
                onClick={() => setSelectedId(null)}
              >
                Close
              </button>
            </div>
            {detailLoading ? (
              <Loading label="Loading order details…" />
            ) : detailError ? (
              <ErrorMessage error={detailError} />
            ) : (
              detail && (
                <>
                  <div className="detail-grid">
                    <div>
                      <span>Customer</span>
                      <strong>{detail.customerName}</strong>
                      <small>
                        {detail.email}
                        {detail.city ? ` · ${detail.city}` : ""}
                      </small>
                    </div>
                    <div>
                      <span>Date</span>
                      <strong>{formatDate(detail.createdAt)}</strong>
                    </div>
                    <div>
                      <span>Status</span>
                      <strong className={`status-pill status-${detail.status}`}>
                        {detail.status}
                      </strong>
                    </div>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Quantity</th>
                          <th>Historical unit price</th>
                          <th>Item total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(detail.products || []).map((item) => (
                          <tr key={item.productId}>
                            <td>{item.productName}</td>
                            <td>{item.quantity}</td>
                            <td>{formatCurrency(item.unitPrice)}</td>
                            <td>
                              {formatCurrency(
                                Number(item.unitPrice) * item.quantity,
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="order-total">
                    <span>Order total</span>
                    <strong>{formatCurrency(detail.total)}</strong>
                  </div>
                </>
              )
            )}
          </section>
        </div>
      )}
    </section>
  );
}
