import { useEffect } from "react";

function ProtectedRoute({ isAuthenticated, onNavigate, children }) {
  useEffect(() => {
    if (!isAuthenticated) {
      onNavigate("/login", { replace: true });
    }
  }, [isAuthenticated, onNavigate]);

  if (!isAuthenticated) {
    return null;
  }

  return children;
}

export default ProtectedRoute;

