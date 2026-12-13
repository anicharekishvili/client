import { useState } from "react";
import api from "../api/axios";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

function RegisterPage({ onNavigate }) {
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

    if (form.password.length < MIN_PASSWORD_LENGTH) {
      setError(
        `პაროლი უნდა შეიცავდეს მინიმუმ ${MIN_PASSWORD_LENGTH} სიმბოლოს.`
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("პაროლები არ ემთხვევა.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/register", {
        email: trimmedEmail,
        password: form.password,
      });
      onNavigate("/login?registered=1");
    } catch (err) {
      setError(
        err.response?.data?.message || "რეგისტრაცია ვერ მოხერხდა."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="page-header">
        <h1>რეგისტრაცია</h1>
      </div>

      <form className="form-card auth-card" onSubmit={handleSubmit} noValidate>
        {error && <div className="form-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="register-email">ელ.ფოსტა *</label>
          <input
            id="register-email"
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
          <label htmlFor="register-password">პაროლი *</label>
          <input
            id="register-password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="მინიმუმ 6 სიმბოლო"
            autoComplete="new-password"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="register-confirm-password">
            გაიმეორეთ პაროლი *
          </label>
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="გაიმეორეთ პაროლი"
            autoComplete="new-password"
            required
          />
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? "იგზავნება..." : "რეგისტრაცია"}
          </button>
        </div>

        <p className="auth-switch">
          უკვე გაქვთ ანგარიში?{" "}
          <button
            type="button"
            className="link-btn"
            onClick={() => onNavigate("/login")}
          >
            შესვლა
          </button>
        </p>
      </form>
    </div>
  );
}

export default RegisterPage;

