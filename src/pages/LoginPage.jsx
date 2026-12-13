import { useState } from "react";
import api from "../api/axios";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginPage({ onNavigate, onLogin }) {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showRegisteredNotice, setShowRegisteredNotice] = useState(
    () => new URLSearchParams(window.location.search).get("registered") === "1"
  );

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setShowRegisteredNotice(false);

    const trimmedEmail = form.email.trim();

    if (!trimmedEmail) {
      setError("გთხოვთ შეიყვანოთ ელ.ფოსტა.");
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError("გთხოვთ შეიყვანოთ სწორი ელ.ფოსტის ფორმატი.");
      return;
    }

    if (!form.password) {
      setError("გთხოვთ შეიყვანოთ პაროლი.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/login", {
        email: trimmedEmail,
        password: form.password,
      });

      if (data?.token) {
        if (onLogin) {
          onLogin(data.token);
        } else {
          localStorage.setItem("token", data.token);
        }
      }

      onNavigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "შესვლა ვერ მოხერხდა."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="page-header">
        <h1>შესვლა</h1>
      </div>

      <form className="form-card auth-card" onSubmit={handleSubmit} noValidate>
        {showRegisteredNotice && (
          <div className="form-success">
            რეგისტრაცია წარმატებით დასრულდა! ახლა შეგიძლიათ შეხვიდეთ ანგარიშში.
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="login-email">ელ.ფოსტა *</label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="name@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password">პაროლი *</label>
          <input
            id="login-password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="შეიყვანეთ პაროლი"
            autoComplete="current-password"
            required
          />
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? "მიმდინარეობს..." : "შესვლა"}
          </button>
        </div>

        <p className="auth-switch">
          არ გაქვთ ანგარიში?{" "}
          <button
            type="button"
            className="link-btn"
            onClick={() => onNavigate("/register")}
          >
            რეგისტრაცია
          </button>
        </p>
      </form>
    </div>
  );
}

export default LoginPage;

