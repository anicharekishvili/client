import { useEffect, useState } from "react";
import api from "../api/axios";

function getSearchFromUrl() {
  return new URLSearchParams(window.location.search).get("search") || "";
}

function syncSearchToUrl(value) {
  const trimmed = value.trim();
  const params = new URLSearchParams(window.location.search);

  if (trimmed) {
    params.set("search", trimmed);
  } else {
    params.delete("search");
  }

  const queryString = params.toString();
  const nextUrl = queryString
    ? `${window.location.pathname}?${queryString}`
    : window.location.pathname;

  window.history.replaceState({}, "", nextUrl);
}

function ProductsPage({ onNavigate, isAuthenticated }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState(getSearchFromUrl);
  const [debouncedSearch, setDebouncedSearch] = useState(() =>
    getSearchFromUrl().trim()
  );
  const [loadedQuery, setLoadedQuery] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    function handlePopState() {
      const nextSearch = getSearchFromUrl();
      setSearch(nextSearch);
      setDebouncedSearch(nextSearch.trim());
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        const { data } = await api.get("/products", {
          params: debouncedSearch ? { search: debouncedSearch } : {},
          signal: controller.signal,
        });
        setProducts(data);
        setError("");
        setLoadedQuery(debouncedSearch);
      } catch (err) {
        if (controller.signal.aborted || err.code === "ERR_CANCELED") {
          return;
        }
        setError(
          err.response?.data?.message || "პროდუქტების ჩატვირთვა ვერ მოხერხდა."
        );
        setLoadedQuery(debouncedSearch);
      }
    }

    loadProducts();

    return () => {
      controller.abort();
    };
  }, [debouncedSearch, retryCount]);

  function handleSearchChange(e) {
    const nextValue = e.target.value;
    setSearch(nextValue);
    syncSearchToUrl(nextValue);
  }

  function handleClearSearch() {
    setSearch("");
    setDebouncedSearch("");
    syncSearchToUrl("");
  }

  function handleRetry() {
    setError("");
    setLoadedQuery(null);
    setRetryCount((count) => count + 1);
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `ნამდვილად გსურთ "${product.name}"-ის წაშლა?`
    );
    if (!confirmed) return;

    setActionError("");
    setDeletingId(product._id);
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((prev) => prev.filter((item) => item._id !== product._id));
    } catch (err) {
      setActionError(
        err.response?.data?.message || "პროდუქტის წაშლა ვერ მოხერხდა."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const isInitialLoading = loadedQuery === null && !error;
  const isSearching =
    loadedQuery !== null &&
    (loadedQuery !== debouncedSearch || search.trim() !== debouncedSearch) &&
    !error;

  return (
    <>
      <div className="page-header">
        <h1>პროდუქტები</h1>
        {!isInitialLoading && !error && (
          <span className="product-count">
            {isSearching
              ? "იძებნება..."
              : debouncedSearch
              ? `ნაპოვნია: ${products.length}`
              : `სულ: ${products.length}`}
          </span>
        )}
      </div>

      <div className="search-bar">
        <input
          type="text"
          className="search-input"
          value={search}
          onChange={handleSearchChange}
          placeholder="ძიება პროდუქტის სახელით..."
          aria-label="ძიება პროდუქტის სახელით"
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            onClick={handleClearSearch}
            aria-label="ძიების გასუფთავება"
          >
            ×
          </button>
        )}
      </div>

      {actionError && <div className="form-error">{actionError}</div>}

      {isInitialLoading && (
        <div className="state-box">
          <div className="spinner" />
          <p>პროდუქტები იტვირთება...</p>
        </div>
      )}

      {!isInitialLoading && error && (
        <div className="state-box error">
          <h2>დაფიქსირდა შეცდომა</h2>
          <p>{error}</p>
          <button className="btn btn-danger" onClick={handleRetry}>
            თავიდან ცდა
          </button>
        </div>
      )}

      {!isInitialLoading &&
        !error &&
        !isSearching &&
        products.length === 0 &&
        !debouncedSearch && (
          <div className="state-box">
            <h2>პროდუქტები არ მოიძებნა</h2>
            <p>სია ცარიელია — ჯერ არცერთი პროდუქტი არ არის დამატებული.</p>
            {isAuthenticated && (
              <button
                className="btn btn-primary state-action"
                onClick={() => onNavigate("/add")}
              >
                + პირველი პროდუქტის დამატება
              </button>
            )}
          </div>
        )}

      {!isInitialLoading &&
        !error &&
        !isSearching &&
        products.length === 0 &&
        debouncedSearch && (
          <div className="state-box">
            <h2>შედეგი არ მოიძებნა</h2>
            <p>„{debouncedSearch}“-ზე შესაბამისი პროდუქტი ვერ მოიძებნა.</p>
            <button
              type="button"
              className="btn btn-secondary state-action"
              onClick={handleClearSearch}
            >
              ძიების გასუფთავება
            </button>
          </div>
        )}

      {!isInitialLoading && !error && products.length > 0 && (
        <div className="product-grid">
          {products.map((product) => {
            const isDeleting = deletingId === product._id;

            return (
              <article key={product._id} className="product-card">
                <div>
                  <div className="card-top">
                    <h2 className="product-name">{product.name}</h2>
                    <span
                      className={`badge ${
                        product.inStock ? "in-stock" : "out-of-stock"
                      }`}
                    >
                      {product.inStock ? "მარაგშია" : "ამოწურულია"}
                    </span>
                  </div>

                  {product.category && (
                    <span className="product-category">{product.category}</span>
                  )}

                  {product.description && (
                    <p className="product-description">{product.description}</p>
                  )}
                </div>

                <div>
                  <div className="card-footer">
                    <span className="product-price">
                      {Number(product.price).toFixed(2)} ₾
                    </span>
                    <span className="product-quantity">
                      რაოდენობა: {product.quantity}
                    </span>
                  </div>

                  {isAuthenticated && (
                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-edit"
                        onClick={() => onNavigate(`/edit/${product._id}`)}
                        disabled={isDeleting}
                      >
                        რედაქტირება
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-delete"
                        onClick={() => handleDelete(product)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? "იშლება..." : "წაშლა"}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

export default ProductsPage;
