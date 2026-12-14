import { useEffect, useState } from "react";
import api from "../api/axios";

function ProductFormPage({ productId, onNavigate }) {
  const isEdit = Boolean(productId);

  const [form, setForm] = useState({
    name: "",
    price: "",
    quantity: "1",
    category: "",
    description: "",
    inStock: true,
  });
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!productId) return;

    let ignore = false;

    async function loadProduct() {
      try {
        const { data } = await api.get(`/products/${productId}`);
        if (!ignore) {
          setForm({
            name: data.name ?? "",
            price: String(data.price ?? ""),
            quantity: String(data.quantity ?? "0"),
            category: data.category ?? "",
            description: data.description ?? "",
            inStock: Boolean(data.inStock),
          });
          setLoadError("");
        }
      } catch (err) {
        if (!ignore) {
          setLoadError(
            err.response?.data?.message || "პროდუქტის ჩატვირთვა ვერ მოხერხდა."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      ignore = true;
    };
  }, [productId]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    if (name === "name" || name === "description") {
      setAiError("");
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleGenerateDescription() {
    setAiError("");
    const trimmedName = form.name.trim();

    if (!trimmedName) {
      setAiError("აღწერის დასაგენერირებლად ჯერ შეიყვანეთ პროდუქტის სახელი.");
      return;
    }

    setAiLoading(true);
    try {
      const { data } = await api.post("/ai/description", {
        title: trimmedName,
      });
      if (typeof data?.description === "string" && data.description.trim()) {
        setForm((prev) => ({
          ...prev,
          description: data.description,
        }));
      } else {
        setAiError("AI-მ აღწერა ვერ დააგენერირა.");
      }
    } catch (err) {
      setAiError(
        err.response?.data?.message || "AI აღწერის გენერირება ვერ მოხერხდა."
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = form.name.trim();
    const numericPrice = Number(form.price);
    const numericQuantity = Number(form.quantity);

    if (!trimmedName) {
      setError("გთხოვთ შეიყვანოთ პროდუქტის სახელი.");
      return;
    }

    if (form.price === "" || Number.isNaN(numericPrice) || numericPrice < 0) {
      setError("გთხოვთ შეიყვანოთ სწორი ფასი (0 ან მეტი).");
      return;
    }

    if (
      form.quantity === "" ||
      Number.isNaN(numericQuantity) ||
      numericQuantity < 0
    ) {
      setError("გთხოვთ შეიყვანოთ სწორი რაოდენობა (0 ან მეტი).");
      return;
    }

    const payload = {
      name: trimmedName,
      price: numericPrice,
      quantity: numericQuantity,
      category: form.category.trim(),
      description: form.description.trim(),
      inStock: form.inStock,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await api.put(`/products/${productId}`, payload);
      } else {
        await api.post("/products", payload);
      }
      onNavigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (isEdit
          ? "პროდუქტის განახლება ვერ მოხერხდა."
          : "პროდუქტის დამატება ვერ მოხერხდა.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>
          {isEdit ? "პროდუქტის რედაქტირება" : "ახალი პროდუქტის დამატება"}
        </h1>
      </div>

      {loading && (
        <div className="state-box">
          <div className="spinner" />
          <p>პროდუქტი იტვირთება...</p>
        </div>
      )}

      {!loading && loadError && (
        <div className="state-box error">
          <h2>დაფიქსირდა შეცდომა</h2>
          <p>{loadError}</p>
          <button
            className="btn btn-secondary state-action"
            onClick={() => onNavigate("/")}
          >
            სიაზე დაბრუნება
          </button>
        </div>
      )}

      {!loading && !loadError && (
        <form className="form-card" onSubmit={handleSubmit} noValidate>
          {error && <div className="form-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="name">სახელი *</label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="მაგ. უსადენო ყურსასმენი"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">ფასი (₾) *</label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="0.00"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="quantity">რაოდენობა *</label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="category">კატეგორია</label>
            <input
              id="category"
              name="category"
              type="text"
              value={form.category}
              onChange={handleChange}
              placeholder="მაგ. ელექტრონიკა"
            />
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="description">აღწერა</label>
              <button
                type="button"
                className="btn btn-ai"
                onClick={handleGenerateDescription}
                disabled={aiLoading || submitting || !form.name.trim()}
              >
                {aiLoading ? "Generating..." : "Generate with AI"}
              </button>
            </div>
            <textarea
              id="description"
              name="description"
              rows="3"
              value={form.description}
              onChange={handleChange}
              placeholder="პროდუქტის მოკლე აღწერა..."
            />
            {aiError && (
              <p className="field-error" role="alert">
                {aiError}
              </p>
            )}
          </div>

          <label className="checkbox-group">
            <input
              name="inStock"
              type="checkbox"
              checked={form.inStock}
              onChange={handleChange}
            />
            <span>მარაგშია</span>
          </label>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate("/")}
              disabled={submitting}
            >
              გაუქმება
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? "ინახება..."
                : isEdit
                  ? "ცვლილებების შენახვა"
                  : "პროდუქტის შენახვა"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

export default ProductFormPage;

