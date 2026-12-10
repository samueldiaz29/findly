import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function ProtectedRoute({
  children,
  requireAuth = false,
  allowedRoles = [],
  redirectTo = "/login",
}) {
  const { isAuthenticated, hasRole } = useAuth();
  const location = useLocation();

  if (requireAuth && !isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0) {
    if (!isAuthenticated) {
      return <Navigate to={redirectTo} state={{ from: location }} replace />;
    }

    const authorized = allowedRoles.some((role) => hasRole(role));
    if (!authorized) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}