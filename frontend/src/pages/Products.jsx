import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loading from "../components/Loading.jsx";
import Pagination from "../components/Pagination.jsx";
import useProducts from "../hooks/useProducts.js";
import { getCategories } from "../services/categoryService.js";
import { createProduct, updateProduct } from "../services/productService.js";
import formatCurrency from "../utils/formatCurrency.js";

const PAGE_SIZE = 10;
const blankForm = { name: "", categoryId: "", price: "", stock: "" };

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const categoryId = searchParams.get("category") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const sortBy = searchParams.get("sortBy") || "name";
  const sortOrder = searchParams.get("sortOrder") || "asc";
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const params = {
    search,
    categoryId,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    sortBy,
    sortOrder,
  };
  const {
    data: products,
    total,
    loading,
    error,
    reload,
  } = useProducts(params, { debounceMs: 300 });

  useEffect(() => {
    const controller = new AbortController();
    getCategories({ signal: controller.signal })
      .then(setCategories)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setCategoryError(requestError);
      });
    return () => controller.abort();
  }, []);

  function updateQuery(values) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(values)) {
      if (value === "" || value === null || value === undefined)
        next.delete(key);
      else next.set(key, String(value));
    }
    setSearchParams(next);
  }

  function startEdit(product) {
    setEditing(product);
    setForm({
      name: product.name,
      categoryId: product.categoryId == null ? "" : String(product.categoryId),
      price: String(product.price),
      stock: String(product.stock),
    });
    setFormError(null);
    setNotice("");
  }

  function resetForm() {
    setEditing(null);
    setForm(blankForm);
    setFormError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    setNotice("");
    const name = form.name.trim();
    const price = Number(form.price);
    const stock = Number(form.stock || 0);
    if (
      !name ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setFormError(
        new Error(
          "Enter a product name, a price greater than zero, and a whole-number stock of zero or more.",
        ),
      );
      return;
    }
    const values = {
      name,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      price,
      stock,
    };
    let payload = values;
    if (editing) {
      payload = {};
      for (const key of ["name", "categoryId", "price", "stock"]) {
        if (values[key] !== editing[key]) payload[key] = values[key];
      }
      if (Object.keys(payload).length === 0) {
        setNotice("No product fields changed.");
        return;
      }
    }
    setSaving(true);
    try {
      if (editing) await updateProduct(editing.id, payload);
      else await createProduct(values);
      setNotice(editing ? "Product updated." : "Product created.");
      resetForm();
      reload();
    } catch (requestError) {
      setFormError(requestError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">CATALOG</p>
          <h1>Products</h1>
          <p>Search, filter, and maintain your inventory.</p>
        </div>
      </div>

      <div className="panel toolbar-panel">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search products"
            placeholder="Search products…"
            value={search}
            onChange={(event) =>
              updateQuery({ search: event.target.value, page: 1 })
            }
          />
        </label>
        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(event) =>
            updateQuery({ category: event.target.value, page: 1 })
          }
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort products by"
          value={sortBy}
          onChange={(event) =>
            updateQuery({ sortBy: event.target.value, page: 1 })
          }
        >
          <option value="name">Sort: name</option>
          <option value="price">Sort: price</option>
        </select>
        <button
          className="button button-quiet"
          onClick={() =>
            updateQuery({
              sortOrder: sortOrder === "asc" ? "desc" : "asc",
              page: 1,
            })
          }
        >
          {sortOrder === "asc" ? "↑ Ascending" : "↓ Descending"}
        </button>
        <button
          className="button button-primary"
          onClick={() => {
            resetForm();
            setNotice("");
            document
              .getElementById("product-form")
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
        >
          ＋ Add product
        </button>
      </div>
      <ErrorMessage error={categoryError} />
      <div className="panel table-panel">
        {loading ? (
          <Loading label="Loading products…" />
        ) : error ? (
          <ErrorMessage error={error} onRetry={reload} />
        ) : products.length === 0 ? (
          <EmptyState
            title={
              search || categoryId ? "No matching products" : "No products yet"
            }
            message={
              search || categoryId
                ? "Try changing the search or category filter."
                : "Add a product to begin managing inventory."
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="muted">#{product.id}</td>
                    <td>
                      <strong>{product.name}</strong>
                    </td>
                    <td>
                      {product.categoryName || (
                        <span className="muted">Uncategorized</span>
                      )}
                    </td>
                    <td>{formatCurrency(product.price)}</td>
                    <td>
                      <span
                        className={`stock-pill${product.stock < 10 ? " stock-low" : ""}`}
                      >
                        {product.stock} units
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        className="button button-small button-quiet"
                        onClick={() => startEdit(product)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && (
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(nextPage) => updateQuery({ page: nextPage })}
          />
        )}
      </div>

      <div className="panel form-panel" id="product-form">
        <div className="panel-heading">
          <div>
            <h2>{editing ? `Edit ${editing.name}` : "Add a product"}</h2>
            <p>
              {editing
                ? "Only changed fields are sent to the API."
                : "Add an item to your catalog."}
            </p>
          </div>
          {editing && (
            <button
              className="button button-quiet button-small"
              onClick={resetForm}
            >
              Close
            </button>
          )}
        </div>
        <ErrorMessage error={formError} />
        {notice && (
          <div className="alert alert-success" role="status">
            {notice}
          </div>
        )}
        <form className="product-form" onSubmit={handleSubmit}>
          <label>
            Product name
            <input
              required
              maxLength="200"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />
          </label>
          <label>
            Category
            <select
              value={form.categoryId}
              onChange={(event) =>
                setForm({ ...form, categoryId: event.target.value })
              }
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Price
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.price}
              onChange={(event) =>
                setForm({ ...form, price: event.target.value })
              }
            />
          </label>
          <label>
            Initial stock
            <input
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={(event) =>
                setForm({ ...form, stock: event.target.value })
              }
            />
          </label>
          <div className="form-actions">
            <button className="button button-primary" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create product"}
            </button>
            {editing && (
              <button
                type="button"
                className="button button-quiet"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
