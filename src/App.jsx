import { useCallback, useEffect, useState } from "react";
import ProductsPage from "./pages/ProductsPage";
import ProductFormPage from "./pages/ProductFormPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProtectedRoute from "./components/ProtectedRoute";
import "./App.css";

function getStoredToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      localStorage.removeItem("token");
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

function App() {
  const [path, setPath] = useState(window.location.pathname);
  const [token, setToken] = useState(getStoredToken);
  const isAuthenticated = Boolean(token);

  useEffect(() => {
    function handlePopState() {
      setPath(window.location.pathname);
    }

    function handleStorage() {
      setToken(getStoredToken());
    }

    function handleUnauthorized() {
      localStorage.removeItem("token");
      setToken(null);
    }

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  function handleLogin(newToken) {
    if (newToken) {
      localStorage.setItem("token", newToken);
      setToken(newToken);
    }
  }

  function handleLogout() {
    const confirmed = window.confirm("ნამდვილად გსურთ გასვლა?");
    if (!confirmed) return;

    localStorage.removeItem("token");
    setToken(null);
  }

  const navigate = useCallback((to, { replace = false } = {}) => {
    const current = window.location.pathname + window.location.search;
    if (to === current) return;
    if (replace) {
      window.history.replaceState({}, "", to);
    } else {
      window.history.pushState({}, "", to);
    }
    setPath(window.location.pathname);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  const editMatch = path.match(/^\/edit\/([^/]+)$/);
  const editProductId = editMatch ? editMatch[1] : null;
  const isFormPage = path === "/add" || Boolean(editProductId);
  const isLoginPage = path === "/login";
  const isRegisterPage = path === "/register";

  function renderPage() {
    if (isLoginPage) {
      return <LoginPage onNavigate={navigate} onLogin={handleLogin} />;
    }
    if (isRegisterPage) {
      return <RegisterPage onNavigate={navigate} />;
    }
    if (isFormPage) {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          onNavigate={navigate}
        >
          <ProductFormPage
            key={editProductId || "new"}
            productId={editProductId}
            onNavigate={navigate}
          />
        </ProtectedRoute>
      );
    }
    return (
      <ProductsPage
        onNavigate={navigate}
        isAuthenticated={isAuthenticated}
      />
    );
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => navigate("/")}
          >
            მაღაზია
          </button>

          <div className="nav-links">
            <button
              type="button"
              className={`nav-link ${path === "/" ? "active" : ""}`}
              onClick={() => navigate("/")}
            >
              პროდუქტები
            </button>
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  className={`nav-link nav-link-primary ${path === "/add" ? "active" : ""
                    }`}
                  onClick={() => navigate("/add")}
                >
                  + პროდუქტის დამატება
                </button>
                <button
                  type="button"
                  className="nav-link nav-link-logout"
                  onClick={handleLogout}
                >
                  გასვლა
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`nav-link ${isLoginPage ? "active" : ""}`}
                  onClick={() => navigate("/login")}
                >
                  შესვლა
                </button>
                <button
                  type="button"
                  className={`nav-link ${isRegisterPage ? "active" : ""}`}
                  onClick={() => navigate("/register")}
                >
                  რეგისტრაცია
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="container">{renderPage()}</main>
    </div>
  );
}

export default App;
