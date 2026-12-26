import { useEffect, useMemo, useState } from "react";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loading from "../components/Loading.jsx";
import useProducts from "../hooks/useProducts.js";
import { getCustomers } from "../services/customerService.js";
import { createOrder } from "../services/orderService.js";
import formatCurrency from "../utils/formatCurrency.js";

const CUSTOMER_PAGE_SIZE = 50;

export default function NewOrder() {
  const {
    data: products,
    loading: productsLoading,
    error: productsError,
    reload: reloadProducts,
  } = useProducts({ limit: 100, offset: 0, sortBy: "name", sortOrder: "asc" });
  const [customers, setCustomers] = useState([]);
  const [customersTotal, setCustomersTotal] = useState(0);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerOffset, setCustomerOffset] = useState(0);
  const [customerId, setCustomerId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [items, setItems] = useState([]);
  const [submitError, setSubmitError] = useState(null);
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const productById = useMemo(
    () => new Map(products.map((product) => [Number(product.id), product])),
    [products],
  );
  const total = items.reduce(
    (sum, item) =>
      sum + Number(productById.get(item.productId)?.price || 0) * item.quantity,
    0,
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setCustomersLoading(true);
      setCustomersError(null);
      try {
        const result = await getCustomers({
          search: customerSearch,
          limit: CUSTOMER_PAGE_SIZE,
          offset: customerOffset,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setCustomers(result.data);
          setCustomersTotal(result.total);
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError" && !controller.signal.aborted)
          setCustomersError(requestError);
      } finally {
        if (!controller.signal.aborted) setCustomersLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [customerSearch, customerOffset]);

  function addItem(event) {
    event.preventDefault();
    const id = Number(selectedProductId);
    const product = productById.get(id);
    if (
      !product ||
      product.stock < 1 ||
      items.some((item) => item.productId === id)
    )
      return;
    setItems((current) => [...current, { productId: id, quantity: 1 }]);
    setSelectedProductId("");
    setSubmitError(null);
    setNotice("");
  }

  function changeQuantity(productId, quantity) {
    const product = productById.get(productId);
    const nextQuantity = Math.max(
      1,
      Math.min(Number(quantity) || 1, product?.stock || 1),
    );
    setItems((current) =>
      current.map((item) =>
        item.productId === productId
          ? { ...item, quantity: nextQuantity }
          : item,
      ),
    );
  }

  async function submitOrder(event) {
    event.preventDefault();
    setSubmitError(null);
    setNotice("");
    if (!customerId || items.length === 0) {
      setSubmitError(
        new Error("Choose a customer and add at least one in-stock product."),
      );
      return;
    }
    setSubmitting(true);
    try {
      // The existing backend expects `products`, not the prompt's illustrative `items` key.
      const created = await createOrder({
        customerId: Number(customerId),
        products: items.map(({ productId, quantity }) => ({
          productId,
          quantity,
        })),
      });
      setNotice(`Order #${created.id} was created successfully.`);
      setCustomerId("");
      setSelectedCustomer(null);
      setItems([]);
      reloadProducts();
    } catch (requestError) {
      // Keep the customer, products, and quantities intact on 409 or any other failure.
      setSubmitError(requestError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SALES</p>
          <h1>Create an order</h1>
          <p>Choose a customer and add products to the order.</p>
        </div>
      </div>
      {customersError && <ErrorMessage error={customersError} />}
      {productsError && (
        <ErrorMessage error={productsError} onRetry={reloadProducts} />
      )}
      {productsLoading ? (
        <Loading label="Loading products…" />
      ) : (
        <form onSubmit={submitOrder}>
          <div className="panel form-panel order-customer-panel">
            <label className="field-wide">
              Find customer
              <input
                type="search"
                value={customerSearch}
                placeholder="Search name or email…"
                onChange={(event) => {
                  setCustomerSearch(event.target.value);
                  setCustomerOffset(0);
                }}
              />
            </label>
            <label className="field-wide">
              Customer {customersLoading ? "(loading…)" : ""}
              <select
                required
                disabled={customersLoading || customers.length === 0}
                value={customerId}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setCustomerId(nextId);
                  setSelectedCustomer(
                    customers.find(
                      (customer) => String(customer.id) === nextId,
                    ) || null,
                  );
                }}
              >
                <option value="">Select a customer</option>
                {customerId &&
                  selectedCustomer &&
                  !customers.some(
                    (customer) => String(customer.id) === customerId,
                  ) && (
                    <option value={customerId}>
                      {selectedCustomer.name} · {selectedCustomer.email}
                    </option>
                  )}
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} · {customer.email}
                  </option>
                ))}
              </select>
            </label>
            <div className="pagination">
              <span>
                {customers.length
                  ? `Showing ${customerOffset + 1}–${Math.min(customerOffset + customers.length, customersTotal)} of ${customersTotal} customers`
                  : customersLoading
                    ? "Loading customer matches…"
                    : `No matching customers (${customersTotal} total)`}
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="button button-quiet button-small"
                  disabled={customersLoading || customerOffset === 0}
                  onClick={() =>
                    setCustomerOffset((offset) =>
                      Math.max(0, offset - CUSTOMER_PAGE_SIZE),
                    )
                  }
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="button button-quiet button-small"
                  disabled={
                    customersLoading ||
                    customerOffset + customers.length >= customersTotal
                  }
                  onClick={() =>
                    setCustomerOffset((offset) => offset + CUSTOMER_PAGE_SIZE)
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </div>
          <div className="panel form-panel">
            <div className="panel-heading">
              <div>
                <h2>Order items</h2>
                <p>
                  Each product can be added once. Quantity is limited by current
                  stock.
                </p>
              </div>
            </div>
            {products.length === 0 ? (
              <EmptyState
                title="No products available"
                message="Add products with stock before creating an order."
              />
            ) : (
              <div className="add-order-item">
                <label className="field-wide">
                  Product
                  <select
                    value={selectedProductId}
                    onChange={(event) =>
                      setSelectedProductId(event.target.value)
                    }
                  >
                    <option value="">Select an in-stock product</option>
                    {products.map((product) => (
                      <option
                        key={product.id}
                        value={product.id}
                        disabled={
                          product.stock < 1 ||
                          items.some(
                            (item) => item.productId === Number(product.id),
                          )
                        }
                      >
                        {product.name} · {formatCurrency(product.price)} ·{" "}
                        {product.stock} in stock
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="button button-secondary"
                  disabled={!selectedProductId}
                  onClick={addItem}
                >
                  ＋ Add item
                </button>
              </div>
            )}
            {items.length > 0 && (
              <div className="table-wrap order-items-table">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Unit price</th>
                      <th>Available</th>
                      <th>Quantity</th>
                      <th>Line total</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const product = productById.get(item.productId);
                      return (
                        <tr key={item.productId}>
                          <td>
                            <strong>{product?.name}</strong>
                          </td>
                          <td>{formatCurrency(product?.price)}</td>
                          <td>{product?.stock}</td>
                          <td>
                            <input
                              className="quantity-input"
                              aria-label={`Quantity for ${product?.name}`}
                              type="number"
                              min="1"
                              max={product?.stock}
                              value={item.quantity}
                              onChange={(event) =>
                                changeQuantity(
                                  item.productId,
                                  event.target.value,
                                )
                              }
                            />
                          </td>
                          <td>
                            {formatCurrency(
                              Number(product?.price) * item.quantity,
                            )}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="button button-small button-danger-quiet"
                              onClick={() =>
                                setItems((current) =>
                                  current.filter(
                                    (entry) =>
                                      entry.productId !== item.productId,
                                  ),
                                )
                              }
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {items.length > 0 && (
              <div className="order-total">
                <span>Order total</span>
                <strong>{formatCurrency(total)}</strong>
              </div>
            )}
          </div>
          <ErrorMessage error={submitError} />
          {submitError?.status === 409 && (
            <div className="alert alert-warning">
              {submitError.product?.name
                ? `${submitError.product.name} ran short. `
                : "A product ran short. "}
              The order was not placed. Your selections and quantities are still
              here; review stock and try again.
            </div>
          )}
          {notice && (
            <div className="alert alert-success" role="status">
              {notice}
            </div>
          )}
          <div className="form-actions">
            <button
              className="button button-primary"
              disabled={submitting || items.length === 0}
            >
              {submitting ? "Placing order…" : "Place order"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
